// Opt-in release check: node tests/test_long_export.mjs [composition seconds]
// Requires installed Playwright Chromium, FFmpeg, ffprobe and generated presets.
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, readdirSync, rmSync, statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const duration = Number(process.argv[2] ?? 7200);
assert(Number.isSafeInteger(duration) && duration >= 30 && duration <= 21600,
    'Supply an integer duration between 30 and 21600 seconds');
const sampleRate = 24000;
const frames = duration * 60;
const python = process.env.PYTHON || 'python';
const serverPath = fileURLToPath(new URL('../server.py', import.meta.url));
const home = mkdtempSync(join(tmpdir(), 'sono-long-export-'));
const sourceFile = join(home, 'long-render.flac');
const presetFile = join(home, 'extended-render.mvpreset');
const preset = {
    version: 1,
    id: 'extended-render',
    name: 'Extended render',
    scene: 'layers',
    layers: [
        {type: 'background', color: '#101522'},
        {type: 'bars', count: 16, w: .8, h: .36, y: .72, color: '#77ddff'},
    ],
};

function audioMagnitude(movie, time, frequency) {
    const samples = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(time), '-i', movie,
        '-t', '0.25', '-vn', '-ar', String(sampleRate), '-ac', '1', '-f', 's16le', 'pipe:1']);
    assert(samples.length >= 10000);
    let real = 0;
    let imaginary = 0;
    for (let i = 0; i < samples.length / 2; i++) {
        const sample = samples.readInt16LE(i * 2);
        const angle = 2 * Math.PI * frequency * i / sampleRate;
        real += sample * Math.cos(angle);
        imaginary += sample * Math.sin(angle);
    }
    return Math.hypot(real, imaginary);
}

function framePixels(movie, time) {
    return execFileSync('ffmpeg', ['-v', 'error', '-ss', String(time), '-i', movie,
        '-frames:v', '1', '-vf', 'scale=64:64', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1']);
}

let browser;
let server;
let report;
try {
    const stimulus = `aevalsrc=0.22*sin(2*PI*(440+440*gte(t\\,${duration / 2}))*t)+0.28*exp(-30*mod(t\\,0.5))*sin(2*PI*70*t):s=${sampleRate}`;
    execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', stimulus,
        '-t', String(duration), '-c:a', 'flac', sourceFile]);
    assert(statSync(sourceFile).size <= 512 * 1024 * 1024, 'Fixture exceeds the audio upload limit');
    execFileSync(python, ['-c', 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1],"w"); z.writestr("manifest.json",sys.argv[2]); z.close()',
        presetFile, JSON.stringify(preset)]);
    server = spawn(python, [serverPath, '--no-browser'], {
        env: {...process.env, SONOMOTION_HOME: home},
        stdio: ['ignore', 'pipe', 'inherit'],
    });
    const [chunk] = await once(server.stdout, 'data', {signal: AbortSignal.timeout(30000)});
    const base = chunk.toString().trim().split(/\r?\n/)[0];
    assert.match(base, /^http:\/\/127\.0\.0\.1:\d+\/?$/);
    const info = await (await fetch(new URL('/api/info', base))).json();
    assert(info.ffmpeg, 'The installed FFmpeg must support H.264 and AAC');
    browser = await chromium.launch({
        headless: true,
        executablePath: process.env.SONOMOTION_TEST_CHROMIUM,
        args: process.platform === 'linux' ? ['--disable-dev-shm-usage', '--no-zygote'] : [],
    });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.locator('#catalog button[data-id="05-halo"]').waitFor();
    await page.locator('#presetFile').setInputFiles(presetFile);
    await page.locator('#catalog button[data-id="extended-render"]').click();
    await page.locator('#aspect').selectOption('landscape');
    await page.locator('#res').selectOption('720');
    await page.locator('#music').setInputFiles(sourceFile);
    await page.waitForFunction(() => !document.getElementById('music').disabled, {}, {timeout: 0});
    assert.match(await page.locator('#status').textContent(), /Музыка готова/);
    console.log(`Native audio preparation and disk analysis complete for ${duration} seconds`);

    const request = page.waitForRequest(r => new URL(r.url()).pathname === '/api/export/start');
    const started = Date.now();
    await page.locator('#export').click();
    const sent = await request;
    const params = new URL(sent.url()).searchParams;
    assert(params.get('audio_session'), 'Export must reuse the disk analysis session');
    assert.equal(Number(params.get('frames')), frames);
    assert.equal(sent.postDataBuffer()?.length ?? 0, 0);
    report = setInterval(async () => {
        try {
            console.log(await page.locator('#status').textContent({timeout: 2000}));
        } catch {
            // The browser may be closing while the progress report is pending.
        }
    }, 60000);
    await page.waitForFunction(() => {
        const status = document.getElementById('status');
        return status.textContent.startsWith('Видео сохранено:') || status.classList.contains('error');
    }, {}, {timeout: 0});
    assert.match(await page.locator('#status').textContent(), /^Видео сохранено:/);
    const movies = readdirSync(info.output).filter(name => name.endsWith('.mp4'));
    assert.equal(movies.length, 1);
    const movie = join(info.output, movies[0]);
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', movie]));
    const video = probe.streams.find(stream => stream.codec_type === 'video');
    const audio = probe.streams.find(stream => stream.codec_type === 'audio');
    assert.equal(video.codec_name, 'h264');
    assert.equal(audio.codec_name, 'aac');
    assert.equal(video.r_frame_rate, '60/1');
    assert.equal(Number(video.nb_frames), frames);
    assert.equal(video.width, 1280);
    assert.equal(video.height, 720);
    assert(Math.abs(Number(probe.format.duration) - duration) < .08);
    assert(audioMagnitude(movie, 5, 440) > 4 * audioMagnitude(movie, 5, 880));
    assert(audioMagnitude(movie, duration - 5, 880) > 4 * audioMagnitude(movie, duration - 5, 440));
    const early = framePixels(movie, 5.05);
    const late = framePixels(movie, duration - 4.95);
    assert.equal(early.length, 64 * 64 * 3);
    assert.equal(late.length, early.length);
    assert(!early.equals(late));
    assert.deepEqual(errors, []);
    console.log(`End-to-end export passed: ${duration} seconds, ${frames} frames, H.264/AAC, 60 FPS (${Math.round((Date.now() - started) / 1000)} s export check)`);
} finally {
    clearInterval(report);
    if (browser) await browser.close();
    if (server && server.exitCode === null && server.signalCode === null) {
        const stopped = once(server, 'exit');
        server.kill();
        await stopped;
    }
    rmSync(home, {recursive: true, force: true});
}
