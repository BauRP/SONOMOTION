#pragma once
#include <cstdint>

// Decisions are not cached. Ask the current Steam client again before an install.
namespace sono {
using Id = std::uint32_t;
enum class Access : int { invalid = -1, unavailable = 0, owned = 1, installed = 2 };

template<class Apps>
Access access(Apps *apps, Id expected, Id running, Id requested) {
    if (!apps || !expected || running != expected || !requested ||
        !apps->BIsSubscribedApp(expected)) return Access::invalid;
    if (requested == expected) return Access::owned;
    if (!apps->BIsSubscribedApp(requested)) return Access::unavailable;
    return apps->BIsDlcInstalled(requested) ? Access::installed : Access::owned;
}

template<class Apps>
bool install(Apps *apps, Id expected, Id running, Id requested) {
    if (expected == requested) return false;
    const auto decision = access(apps, expected, running, requested);
    if (decision == Access::installed) return true;
    if (decision != Access::owned) return false;
    apps->InstallDLC(requested);
    return true;
}
}
