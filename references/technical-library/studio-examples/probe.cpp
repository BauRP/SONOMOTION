// Synthetic coordinates in metres. No SONOMOTION renderer or game assets involved.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include "spring.h"
#include "reference.h"

static void require(bool ok) { if (!ok) std::abort(); }

static void foot(int hz) {
    bool state, lock;
    vec3 p, v, point, target, off, vel;
    const vec3 start(0, .04f, 0);
    contact_reset(state, lock, p, v, point, target, off, vel, start, {}, false);
    auto tick = [&](vec3 in, bool down) {
        contact_update(state, lock, p, v, point, target, off, vel, in, down,
                       .15f, .04f, .05f, 1.f/hz);
        require(std::isfinite(length(p)));
    };
    tick(start, true);
    float drift = 0;
    for (int i=1; i<=hz; ++i) {
        tick(start + vec3(.05f * i/hz, 0, 0), true);
        drift = fmaxf(drift, length(p-start));
        require(lock && drift < .0001f);
    }
    tick(start + vec3(.19f,0,0), true);
    require(!lock);
    for(int i=0; i<hz; ++i) tick(start, false);
    tick(start, true);
    require(lock);
    tick(start, false);
    require(!lock);
    std::printf("foot %d Hz: drift %.6f m, distance and lift release OK\n", hz, drift);
}

int main() {
    foot(30); foot(60);
    // Diagnostic only: the reference uses a cross product as the turn axis.
    // A 180 degree turn has no unique axis, so report the residual separately.
    {
        quat root, mid;
        const vec3 bend(.24f,.18f,0), end(.48f,0,0), reverse(-.48f,0,0);
        ik_two_bone(root,mid,{},bend,end,reverse,{0,1,0},{},{},{},.01f);
        vec3 actual=quat_mul_vec3(root,bend) + quat_mul_vec3(quat_mul(root,mid),end-bend);
        std::printf("180 degree diagnostic: target error %.6f m\n",length(actual-reverse));
        // For this symmetric fixture, turn the whole chain around its bend
        // direction first. This keeps the elbow on the same side.
        const quat turn=quat_from_angle_axis(PIf,{0,1,0});
        vec3 turned_bend=quat_mul_vec3(turn,bend);
        vec3 turned_end=quat_mul_vec3(turn,end);
        ik_two_bone(root,mid,{},turned_bend,turned_end,reverse,{0,1,0},turn,turn,{},.01f);
        vec3 elbow=quat_mul_vec3(root,bend);
        actual=elbow+quat_mul_vec3(quat_mul(root,mid),end-bend);
        require(length(actual-reverse)<.0001f && elbow.y>0);
        std::printf("180 degree fixture with explicit axis: %.7f m\n",length(actual-reverse));
    }
    const vec3 a(0,0,0), b(.24f,.18f,0), c(.48f,0,0), pole(0,1,0);
    float worst = 0;
    int limited = 0;
    for(int i=0;i<360;++i) {
        float phase = 2*PIf*i/360;
        vec3 goal(.47f+.2f*cosf(phase), .1f*sinf(phase), .08f);
        quat upper, lower;
        ik_two_bone(upper, lower, a,b,c, goal, pole, {}, {}, {}, .01f);
        vec3 elbow = quat_mul_vec3(upper,b);
        vec3 wrist = elbow + quat_mul_vec3(quat_mul(upper,lower), c-b);
        require(fabsf(length(elbow)-.3f)<.0001f && fabsf(length(wrist-elbow)-.3f)<.0001f);
        require(dot(elbow-wrist*.5f,pole)>0);
        if(length(goal)>.59f) {goal=.59f*normalize(goal); ++limited;}
        float error=length(wrist-goal);
        require(error<.0001f);
        worst=fmaxf(worst,error);
    }
    require(limited>0 && limited<360);
    std::printf("arm: 360 targets, %d limited, maximum error %.7f m\n",limited,worst);
}
