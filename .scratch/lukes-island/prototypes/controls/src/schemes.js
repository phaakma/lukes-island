// PROTOTYPE. The three sets of controls, in the words the player reads.
export const SCHEMES = {
  one: { name: 'One button', about: 'One button does whatever makes sense: it says "Pick up", "Get in" or "Put down" as you go.' },
  tap: { name: 'Tap the thing', about: 'Tap or click the thing itself. In vehicles you steer by looking where you want to go.' },
  jobs: { name: 'A button for each job', about: 'Every job has its own button, always in the same place. Vehicles have Go and Back pedals.' },
};
const SAME = [
  ['Walk and look', 'WASD or arrows, and the mouse', 'Left thumb walks, right thumb looks'],
  ['Jump', 'Space', 'Jump button'],
  ['Ladder', 'Walk into it. W goes up, S goes down', 'Walk into it. Push up to climb, pull down to go down'],
  ['Ledge', 'Walk along it. Only a jump takes you off', 'Walk along it. Only a jump takes you off'],
  ['Life Raft', 'Walk into the sea, then move as usual', 'Walk into the sea, then move as usual'],
];
export const HELP = {
  one: [...SAME.slice(0, 1), ['Run', 'Shift', 'Push the left thumb further out'], ...SAME.slice(1, 2), ['Duck', 'C', 'Duck button, on and off'],
    ['Pick up, put down, get in, get out, push, switch', 'E', 'The big button'], ...SAME.slice(2),
    ['Jeep and Boat', 'W go, S slow and reverse, A and D steer', 'Left thumb: up goes, down reverses, sideways steers'],
    ['Plane', 'W faster, S slower, A and D turn, mouse lifts the nose', 'Left thumb: faster, slower, turn. Right thumb lifts the nose'],
    ['Machine gun', 'Mouse aims, hold left button to fire', 'Right thumb aims, hold the big button to fire']],
  tap: [...SAME.slice(0, 1), ['Run', 'Shift', 'Push the left thumb further out'], ...SAME.slice(1, 2), ['Duck', 'C', 'Duck button, on and off'],
    ['Pick up, get in, push, switch', 'Left-click the thing', 'Tap the thing'], ['Put down, get out, let go', 'Right-click', 'Button at the bottom'], ...SAME.slice(2),
    ['Jeep and Boat', 'W go, S slow and reverse, look to steer', 'Left thumb: up goes, down reverses. Look to steer'],
    ['Plane', 'W faster, S slower, and it flies where you look', 'Left thumb: faster, slower. It flies where you look'],
    ['Machine gun', 'Mouse aims, hold left button to fire', 'Hold and drag your right thumb: aims and fires']],
  jobs: [...SAME.slice(0, 1), ['Run', 'Shift', 'Run button, on and off'], ...SAME.slice(1, 2), ['Duck', 'C', 'Duck button, on and off'],
    ['Pick up', 'E', 'Take button'], ['Put down', 'Q', 'Drop button'], ['Get in and out', 'F', 'In/Out button'], ['Push, switch, use the gun', 'R', 'Use button'], ...SAME.slice(2),
    ['Jeep and Boat', 'W go, S slow and reverse, A and D steer', 'Go and Back pedals, left thumb steers'],
    ['Plane', 'Shift faster, C slower, A and D turn, S nose up, W nose down', 'Faster and Slower buttons. Left thumb: turn, pull back to climb'],
    ['Machine gun', 'Mouse aims, hold left button to fire', 'Right thumb aims, hold Fire']],
};
