// Compile x64 against the publisher's official Steamworks SDK.
#include <steam/steam_api.h>
#include "steam_policy.h"
#include <cstring>
#define EXPORT extern "C" __declspec(dllexport)
namespace {
    struct Installs {
        bool changed = false;
        HAuthTicket ticket = k_HAuthTicketInvalid;
        int size = 0;
        unsigned char bytes[2560] = {};
        void response(GetTicketForWebApiResponse_t *event) {
            if (ticket == k_HAuthTicketInvalid || event->m_hAuthTicket != ticket) return;
            size = -1;
            if (event->m_eResult == k_EResultOK && event->m_cubTicket > 0 &&
                event->m_cubTicket <= static_cast<int>(sizeof(bytes))) {
                size = event->m_cubTicket;
                std::memcpy(bytes,event->m_rgubTicket,size);
            }
        }
        CCallback<Installs, GetTicketForWebApiResponse_t> proof;
        void installed(DlcInstalled_t *) { changed = true; }
        CCallback<Installs, DlcInstalled_t> listener;
        Installs() : proof(this, &Installs::response), listener(this, &Installs::installed) {}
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
EXPORT unsigned long long CurrentAccount() {
    return application && SteamUser() ? SteamUser()->GetSteamID().ConvertToUint64() : 0;
}
EXPORT void EndProof() {
    if (!installs) return;
    if (installs->ticket != k_HAuthTicketInvalid && SteamUser())
        SteamUser()->CancelAuthTicket(installs->ticket);
    installs->ticket = k_HAuthTicketInvalid;
    installs->size = 0;
    std::memset(installs->bytes,0,sizeof(installs->bytes));
}
EXPORT int BeginProof() {
    if (!installs || !SteamUser()) return 0;
    EndProof();
    installs->ticket = SteamUser()->GetAuthTicketForWebApi("sonomotion-dlc");
    return installs->ticket != k_HAuthTicketInvalid;
}
EXPORT int ReadProof(unsigned char *data, int capacity) {
    if (!installs || !data) return -1;
    SteamAPI_RunCallbacks();
    if (installs->size > capacity) return -1;
    if (installs->size > 0) std::memcpy(data,installs->bytes,installs->size);
    return installs->size;
}
EXPORT void StopStore() {
    if (!application) return;
    EndProof();
    application = 0;
    delete installs;
    installs = nullptr;
    SteamAPI_Shutdown();
}
