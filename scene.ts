import Phaser from "phaser";
class Workshop extends Phaser.Scene {
  preload() {
    this.load.image("room", "./assets/backgrounds/workshop.png");
    this.load.image("witch", "./assets/characters/witch.png");
    this.load.image("pot", "./assets/objects/cauldron.png");
  }
  create() {
    this.add.image(400, 300, "room").setDisplaySize(800, 600);
    const witch = this.add
      .image(348, 574, "witch")
      .setOrigin(0.5, 1)
      .setDisplaySize(396, 396);
    this.tweens.add({
      targets: witch,
      angle: 1.8,
      y: 570,
      yoyo: true,
      repeat: -1,
      duration: 1900,
      ease: "Sine.inOut",
    });
    this.add.image(476, 460, "pot").setDisplaySize(240, 240);
    for (let i = 0; i < 6; i++)
      this.add.ellipse(
        476,
        423,
        139 - i * 5,
        35 - i * 2,
        [0x564127, 0x899441, 0xa5ac49, 0xbaca58, 0xbaca58, 0xc6d761][i],
      );
    const glow = this.add.ellipse(476, 400, 208, 122, 0xffec83, 0.09);
    this.tweens.add({
      targets: glow,
      alpha: 0.25,
      duration: 1400,
      repeat: -1,
      yoyo: true,
    });
    for (let i = 0; i < 14; i++) {
      const x = 425 + Math.random() * 100;
      const ball = this.add
        .circle(x, 423, 2 + (i % 6), 0xfff8a2, 0.65)
        .setStrokeStyle(1, 0xffffdb);
      this.tweens.add({
        targets: ball,
        y: 301 + i * 6,
        x: x + 12,
        alpha: 0,
        delay: i * 208,
        duration: 2200 + i * 53,
        repeat: -1,
      });
    }
  }
}
new Phaser.Game({
  type: Phaser.CANVAS,
  width: 800,
  height: 600,
  parent: "stage",
  scene: Workshop,
  pixelArt: true,
  audio: { noAudio: true },
  banner: false,
  fps: { target: 30, forceSetTimeOut: true },
});
