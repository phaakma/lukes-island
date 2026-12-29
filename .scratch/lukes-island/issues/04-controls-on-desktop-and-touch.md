# Controls on desktop and touch

Type: prototype
Status: resolved
Assignee: Paul Haakma
Blocked by: 03
Map: [Luke's Island](../map.md)

## Question

What are the controls for each activity on keyboard and mouse, and on touch?

Cover walking, running, jumping, ducking, climbing, picking up and carrying, the Life Raft, Jeep, Boat, Plane and machine guns. Decide where climbing is allowed, and how the player learns the controls: a how-to-play screen, on-screen prompts, or both.


From [The Diamond Mine](09-diamond-mine.md): controls must also cover ladders, edging along ledges, pushing the ore cart and switching its track.

## Progress

Prototype built on 30 December 2026: [Controls test](../prototypes/controls/README.md), also on a [private page](https://claude.ai/artifact/KSsa4F3Qr5SdrND5BpYpSr) for phones and tablets. The result is in the Answer below.

It is a practice yard on the runway with 14 things to try, and three sets of controls to swap between while playing:

1. **One button:** one button does whatever makes sense, and says what it will do.
2. **Tap the thing:** tap or click the thing itself; vehicles steer where you look.
3. **A button for each job:** fixed buttons for take, drop, in/out and use; vehicles have pedals.

### Tested by script

All 14 things work in all three sets, with simulated keyboard and simulated touch, in Edge. Layout checked at 844 x 390 and 1024 x 768. No real phone or tablet has been tried.

The Jeep, Boat and Plane handling is a stand-in. Tickets [06](06-hauling-with-the-jeep-and-boat.md) and [07](07-flying-and-the-escape.md) settle how they feel.

## Answer

Chosen by Paul and Luke, 30 December 2026, after trying the prototype: **One button**. One button does whatever makes sense, and its label says what it will do.

| Activity | Keyboard and mouse | Touch |
|---|---|---|
| Walk and look | WASD or arrows, mouse | Left thumb, right thumb |
| Run | Hold Shift | Push the left thumb further out |
| Jump | Space | Jump button |
| Duck | Hold C | Duck button, on and off |
| Pick up, put down, get in, get out, push the cart, switch the track | E | The big button |
| Ladder | Walk into it; W up, S down | Walk into it; push up, pull down |
| Ledge | Walk along it; only a jump takes you off | Same |
| Ore cart, once holding it | W pushes, S pulls back | Left thumb up and down |
| Life Raft | Walk into the sea, then move as usual | Same |
| Jeep and Boat | W and S go and reverse, A and D steer | Left thumb |
| Plane | W and S speed, A and D turn, mouse lifts the nose | Left thumb for speed and turning, right thumb lifts the nose |
| Machine gun | Mouse aims, hold left button to fire, E steps away | Right thumb aims, hold the big button to fire |

- **View from the Jeep:** the windscreen must not block the driver's view. Paul found the prototype's top bar right at eye height; it is now an open frame that the driver looks through.

### Assumptions, not discussed

These were proposed and in the prototype, but Paul and Luke did not comment on them.

- **Run and duck on a keyboard:** hold the key.
- **Climbing:** ladders only, plus jumping onto things up to about waist height. Free climbing would let players skip the adventure bits on the Mountain path.
- **Learning:** both a how-to-play screen in the menu and short hints on screen. A movement hint stops once the player has done the thing.
- **Full hands:** no ladder, cart or gun while carrying something bulky. Getting into a vehicle takes it along. It cannot be put down at sea, so nothing is lost.
- **Getting out:** only when slow, and never in the air.

### What this asks of other work

- **The build:** the game in the root `src` folder still has stand-in controls. The prototype is throwaway, so these need building properly.
- **Jeep, Boat and Plane:** check the view from the driver's seat, not just the outside.
