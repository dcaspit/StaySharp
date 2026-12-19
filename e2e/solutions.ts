// Reference programs are test fixtures only, never imported by the game.
export const solutions = [
  `move("right", 4);
openDoor();`,
  `move("right", 4);
jump();
attack();
move("down", 4);
openDoor();`,
  `const steps: number = 3;
move("up", steps);
move("right", steps);
openDoor();`,
  `for (let i = 0; i < 3; i++) {
  move("right", 2);
  move("up", 1);
}
openDoor();`,
  `for (let i = 0; i < 7; i++) {
  if (enemyAhead()) attack();
  move("right", 1);
}
openDoor();`,
  `function cross(steps: number): void {
  move("right", steps);
  jump();
}
cross(1);
cross(2);
openDoor();`,
  `const route: Direction[] = ["right", "right", "down", "left", "down"];
for (const dir of route) {
  move(dir, 2);
  if (enemyAhead()) attack();
}
openDoor();`,
]
