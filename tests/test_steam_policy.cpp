#include "../stores/steam_policy.h"
#include <cassert>

struct Purchases {
    bool base = true, dlc = false, installed = false;
    unsigned calls = 0;
    bool BIsSubscribedApp(sono::Id id) const { return id == 11 ? base : id == 22 && dlc; }
    bool BIsDlcInstalled(sono::Id id) const { assert(id == 22); return installed; }
    void InstallDLC(sono::Id id) { assert(id == 22); ++calls; }
};

int main() {
    using namespace sono;
    Purchases user;
    assert(access<Purchases>(nullptr,11,11,22) == Access::invalid);
    assert(access(&user,11,12,22) == Access::invalid);
    assert(access(&user,11,11,0) == Access::invalid);
    assert(access(&user,11,11,11) == Access::owned);
    assert(!install(&user,11,11,11));
    assert(access(&user,11,11,22) == Access::unavailable);
    assert(!install(&user,11,11,22));
    user.dlc = true;
    assert(access(&user,11,11,22) == Access::owned);
    assert(!install(&user,11,12,22));
    assert(!install(&user,11,11,33));
    assert(install(&user,11,11,22) && user.calls == 1);
    user.installed = true;
    assert(access(&user,11,11,22) == Access::installed);
    assert(install(&user,11,11,22) && user.calls == 1);
    user.dlc = false;
    assert(access(&user,11,11,22) == Access::unavailable);
    assert(!install(&user,11,11,22));
    user.dlc = true;
    user.base = false;
    assert(access(&user,11,11,22) == Access::invalid);
    assert(!install(&user,11,11,22) && user.calls == 1);
}
