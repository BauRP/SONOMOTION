#define AppName "SONOMOTION"
[Setup]
AppId={{85DB1193-5E12-498B-A55B-902D6E915FD0}
AppName={#AppName}
AppVersion=0.2.0
DefaultDirName={localappdata}\Programs\SONOMOTION
DefaultGroupName={#AppName}
DisableWelcomePage=no
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
WizardStyle=modern
SetupIconFile=..\desktop\sonomotion.ico
LicenseFile=Personal-test-agreement.txt
OutputDir=..\dist\installer
OutputBaseFilename=SONOMOTION-Setup-x64
Compression=lzma2
SolidCompression=yes
UninstallDisplayIcon={app}\SONOMOTION.exe,0
CloseApplications=yes
RestartApplications=no
[Languages]
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"
[Tasks]
Name: "desktopicon"; Description: "Создать ярлык на рабочем столе"; GroupDescription: "Дополнительные задачи:"
[InstallDelete]
Type: files; Name: "{app}\Preview3D\catalog.txt"
Type: files; Name: "{app}\Preview3D\03-walk-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\08-avatar-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\14-lake-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\15-christmas-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\23-chrome-dj-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\33-neon-hex-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\37-cyan-crowd-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\39-santa-beat-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\41-alien-chamber-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\42-film-dolls-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\43-neon-dance-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\54-silk-echo-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\55-ink-samurai-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\56-violet-headphones-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\63-neon-wanderer-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\67-monochrome-rain-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\69-pigment-tide-3d.mvpreset"
Type: files; Name: "{app}\Preview3D\77-ballet-light-3d.mvpreset"
[Files]
Source: "..\dist\SONOMOTION\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "MicrosoftEdgeWebview2Setup.exe"; Flags: dontcopy
[Icons]
; Use the executable's embedded default icon: Windows resolves it from the target.
Name: "{group}\SONOMOTION"; Filename: "{app}\SONOMOTION.exe"
Name: "{autodesktop}\SONOMOTION"; Filename: "{app}\SONOMOTION.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\SONOMOTION.exe"; Description: "Запустить SONOMOTION"; Flags: nowait postinstall skipifsilent
[Code]
const RuntimeKey = 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
function RuntimeInstalled(): Boolean;
var Version: String;
begin
  Result := (RegQueryStringValue(HKLM32, RuntimeKey, 'pv', Version) and (Version <> '') and (Version <> '0.0.0.0'));
  if not Result then
    Result := (RegQueryStringValue(HKCU, RuntimeKey, 'pv', Version) and (Version <> '') and (Version <> '0.0.0.0'));
end;
function PrepareToInstall(var NeedsRestart: Boolean): String;
var Code: Integer; NetRelease: Cardinal; AppPath, DataPath: String;
begin
  Result := '';
  AppPath := Lowercase(AddBackslash(ExpandConstant('{app}')));
  DataPath := Lowercase(AddBackslash(ExpandConstant('{localappdata}\SONOMOTION')));
  if (Pos(DataPath, AppPath) = 1) or (Pos(AppPath, DataPath) = 1) then begin
    Result := 'Выберите папку установки отдельно от папки пользовательских данных SONOMOTION.';
    Exit;
  end;
  if not RegQueryDWordValue(HKLM32, 'SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full', 'Release', NetRelease) then NetRelease := 0;
  if NetRelease < 528040 then begin
    Result := 'Для SONOMOTION требуется Microsoft .NET Framework 4.8 или новее. Установите обновления Windows и повторите установку.';
    Exit;
  end;
  if not RuntimeInstalled() then begin
    ExtractTemporaryFile('MicrosoftEdgeWebview2Setup.exe');
    if not Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebview2Setup.exe'), '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, Code) then
      Result := 'Не удалось запустить установку Microsoft WebView2.'
    else if not RuntimeInstalled() then
      Result := 'Не удалось установить Microsoft WebView2. Проверьте подключение к интернету и повторите установку.';
  end;
end;
