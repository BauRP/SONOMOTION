// Compile x64 against the publisher's official Steamworks SDK.
#include <steam/steam_api.h>
#include "steam_policy.h"
#define EXPORT extern "C" __declspec(dllexport)
namespace {
    struct Installs {
        bool changed = false;
        void installed(DlcInstalled_t *) { changed = true; }
        CCallback<Installs, DlcInstalled_t> listener;
        Installs() : listener(this, &Installs::installed) {}
    };
    Installs *installs = nullptr;
    AppId_t application = 0;
    AppId_t activeApp() { return application && SteamUtils() ? SteamUtils()->GetAppID() : 0; }
}
EXPORT int StartStore(AppId_t id) {
    if (!id || application || !SteamAPI_Init()) return 0;
    if (!SteamUtils() || !SteamApps() || SteamUtils()->GetAppID() != id ||
        !SteamApps()->BIsSubscribedApp(id)) {
        SteamAPI_Shutdown();
        return 0;
    }
    application = id;
    installs = new Installs();
    return 1;
}
EXPORT int Ownership(AppId_t id) {
    if (!application) return -1;
    return static_cast<int>(sono::access(SteamApps(), application, activeApp(), id));
}
EXPORT int Download(AppId_t id) {
    return application && sono::install(SteamApps(), application, activeApp(), id) ? 1 : 0;
}
EXPORT int Pump() {
    SteamAPI_RunCallbacks();
    if (!installs || !installs->changed) return 0;
    installs->changed = false;
    return 1;
}
EXPORT void StopStore() {
    if (!application) return;
    application = 0;
    delete installs;
    installs = nullptr;
    SteamAPI_Shutdown();
}
