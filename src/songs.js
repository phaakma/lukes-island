// The tunes, one symbol for each half beat: a note, '-' to hold it, or '.' for silence. Drums: k, s and h.
export const SONGS = {
  party: { bpm: 126, parts: [
    { as: 'pan', notes: 'E5 . G5 . G5 E5 . C5  D5 . F5 . A5 - F5 .  G5 . F5 . D5 . B4 .  C5 . E5 . G5 - - .  C6 . B5 . A5 G5 . E5  F5 . A5 . C6 - A5 .  G5 A5 G5 F5 D5 . B4 .  C5 . G4 . C5 - - .  E5 E5 . E5 . D5 C5 .  A4 . C5 . F5 - - .  D5 D5 . D5 . E5 F5 .  G5 . E5 . C5 - - .  C6 . C6 B5 . A5 G5 .  A5 . F5 . A5 - G5 .  F5 . D5 . G5 . B4 .  C5 . E5 . C5 - - .' },
    { as: 'bass', notes: 'C3 . . G2 . . C3 .  F2 . . C3 . . F2 .  G2 . . D3 . . G2 .  C3 . . G2 . . C3 .' }, { as: 'pluck', notes: '. . E4+G4 . . E4+G4 . E4+G4  . . F4+A4 . . F4+A4 . F4+A4  . . F4+B4 . . F4+B4 . F4+B4  . . E4+G4 . . E4+G4 . E4+G4' },
    { as: 'drum', notes: 'kh h sh h kh kh sh h' }] },
  swing: { bpm: 152, swing: true, parts: [
    { as: 'horn', notes: 'D5 . F5 A5 . F5 D5 .  C5 . E5 G5 . E5 C5 .  Bb4 . D5 F5 . A5 . G5  - - - . . A4 C#5 E5  F5 . F5 . E5 F5 . D5  E5 . E5 . D5 E5 . C5  D5 . Bb4 . A4 . C#5 .  D5 - - - . . . .' }, { as: 'bass', notes: 'D3 . A2 . F3 . A2 .  C3 . G2 . E3 . G2 .  Bb2 . F2 . D3 . F2 .  A2 . E3 . C#3 . A2 .' }, { as: 'pluck', notes: '. . F4+A4 . . . F4+A4 .  . . E4+G4 . . . E4+G4 .  . . D4+F4 . . . D4+F4 .  . . E4+G4 . . . E4+C#5 .' }, { as: 'drum', notes: 'h . sh h h . sh h' }] },
  waltz: { bpm: 138, old: true, parts: [
    { as: 'horn', notes: 'A4 - - - C5 -  F5 - - - E5 -  D5 - - - C5 -  A4 - - - - .  Bb4 - - - D5 -  G5 - - - F5 -  E5 - - - D5 -  C5 - - - - .  A4 - - - C5 -  F5 - - - A5 -  G5 - - - F5 -  D5 - - - - .  C5 - F5 - A5 -  G5 - E5 - C5 -  F5 - - - - -  - - - . . .' },
    { as: 'bass', notes: 'F2 . . . . .  C3 . . . . .  F2 . . . . .  C3 . . . . .  G2 . . . . .  C3 . . . . .  C3 . . . . .  F2 . . . . .  F2 . . . . .  C3 . . . . .  Bb2 . . . . .  Bb2 . . . . .  F2 . . . . .  C3 . . . . .  F2 . . . . .  C3 . . . . .' },
    { as: 'pluck', notes: '. . A3+C4 . A3+C4 .  . . A3+C4 . A3+C4 .  . . A3+C4 . A3+C4 .  . . A3+C4 . A3+C4 .  . . Bb3+D4 . Bb3+D4 .  . . Bb3+E4 . Bb3+E4 .  . . Bb3+E4 . Bb3+E4 .  . . A3+C4 . A3+C4 .  . . A3+C4 . A3+C4 .  . . A3+C4 . A3+C4 .  . . Bb3+D4 . Bb3+D4 .  . . Bb3+D4 . Bb3+D4 .  . . A3+C4 . A3+C4 .  . . Bb3+E4 . Bb3+E4 .  . . A3+C4 . A3+C4 .  . . A3+C4 . A3+C4 .' }] },
  theme: { bpm: 88, parts: [
    { as: 'pluck', notes: 'G3 D4 G4 B4 D5 B4 G4 D4  E3 B3 E4 G4 B4 G4 E4 B3  C3 G3 C4 E4 G4 E4 C4 G3  D3 A3 D4 F#4 A4 F#4 D4 A3' }, { as: 'pad', notes: 'G3+B3+D4 - - - - - - -  E3+G3+B3 - - - - - - -  C3+E3+G3 - - - - - - -  D3+F#3+A3 - - - - - - -' },
    { as: 'pan', notes: '. . . . . . . .  . . . . . . . .  . . . . . . . .  . . . . . . . .  B4 - - D5 - - G5 -  F#5 - E5 - - - B4 -  C5 - - E5 - - G5 -  F#5 - - - - - . .  B5 - - A5 - - G5 -  E5 - G5 - - - B4 -  C5 - D5 - E5 - G5 -  A5 - - - F#5 - D5 -  G5 - - - - - - .  . . . . B4 - D5 -  E5 - - D5 - - C5 -  D5 - - - - - . .' }] },
};
