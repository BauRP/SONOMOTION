// Compile x64 against the publisher's official Steamworks SDK.
#include <steam/steam_api.h>
#define EXPORT extern "C" __declspec(dllexport)
namespace {
    struct Installs {
        bool changed = false;
        void installed(DlcInstalled_t *) { changed = true; }
        CCallback<Installs, DlcInstalled_t> listener;
        Installs() : listener(this, &Installs::installed) {}
    };
    Installs *installs = nullptr;
}
EXPORT int StartStore(AppId_t id) {
    if (!SteamAPI_Init()) return 0;
    if (!SteamUtils() || !SteamApps() || SteamUtils()->GetAppID() != id ||
        !SteamApps()->BIsSubscribedApp(id)) {
        SteamAPI_Shutdown();
        return 0;
    }
    installs = new Installs();
    return 1;
}
EXPORT int Ownership(AppId_t id) {
    if (!SteamApps()->BIsSubscribedApp(id)) return 0;
    return SteamApps()->BIsDlcInstalled(id) ? 2 : 1;
}
EXPORT void Download(AppId_t id) { SteamApps()->InstallDLC(id); }
EXPORT int Pump() {
    SteamAPI_RunCallbacks();
    if (!installs || !installs->changed) return 0;
    installs->changed = false;
    return 1;
}
EXPORT void StopStore() {
    delete installs;
    installs = nullptr;
    SteamAPI_Shutdown();
}
