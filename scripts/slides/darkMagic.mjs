// The player carries the curse of the dark magic but never took Sentinel: the curse takes them anyway.
// When Sentinel is theirs, the Sentinel slides tell it instead.
import getSentinelController from "./sentinel.mjs";

export default function getDarkMagicSlides() {
  if (game.player.getBuff("dark-magic-buff") == null || getSentinelController() === "sombra")
    return [];
  return [{
    image: "http://leponeyblanc.fr//media/uploads/news/5d90938b505c1.jpg", // TODO: replace with dark magic art
    subtitle: "You took an uncanny interest in black magic, and it never let go. Ponies called you strange. They heard you muttering to yourself in empty rooms, answering questions nopony had asked. And one day, you simply disappeared. Nopony ever saw you again, and nopony ever found out where you went.",
    duration: 13000
  }];
}
