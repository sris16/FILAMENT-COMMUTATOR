/* =========================================
   ROBOT CHARACTER
   COMMIT 6 - ENHANCED PLAYER RENDERING
========================================= */

function drawPlayer() {
    const x = player.x;
    const y = player.y;

    const walk = Math.sin(playerWalk) * 4;

    // Animated glow intensity
    const glowPulse = 0.5 + Math.sin(electricityPulse * 2) * 0.5;

    ctx.save();

    // Robot energy aura
    const aura = ctx.createRadialGradient(
        x + 17, y + 22, 5,
        x + 17, y + 22, 42
    );

    aura.addColorStop(
        0,
        `rgba(69, 223, 255, ${0.13 + glowPulse * 0.08})`
    );

    aura.addColorStop(1, "rgba(69, 223, 255, 0)");

    ctx.fillStyle = aura;

    ctx.beginPath();
    ctx.ellipse(
        x + 17,
        y + 22,
        42,
        48,
        0,
        0,
        Math.PI * 2
    );
    ctx.fill();

    // Robot shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";

    ctx.beginPath();
    ctx.ellipse(
        x + 17,
        y + 42,
        20,
        6,
        0,
        0,
        Math.PI * 2
    );
    ctx.fill();

    // Backpack
    ctx.fillStyle = "#8c4c12";
    ctx.fillRect(x - 5, y + 13, 10, 20);

    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x - 6, y + 17, 4, 9);

    ctx.fillStyle = "#3bc9ff";
    ctx.fillRect(x - 4, y + 22, 3, 5);

    // Legs
    ctx.save();

    ctx.translate(x + 11, y + 31);
    ctx.rotate(walk * 0.035);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(-4, 0, 9, 11);

    ctx.fillStyle = "#202e3c";
    ctx.fillRect(-5, 8, 11, 5);

    ctx.restore();

    ctx.save();

    ctx.translate(x + 23, y + 31);
    ctx.rotate(-walk * 0.035);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(-4, 0, 9, 11);

    ctx.fillStyle = "#202e3c";
    ctx.fillRect(-5, 8, 11, 5);

    ctx.restore();

    // Main body glow
    ctx.shadowColor = "#45dfff";
    ctx.shadowBlur = 7 + glowPulse * 7;

    // Main body
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x + 5, y + 13, 25, 22);

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ffd166";
    ctx.fillRect(x + 8, y + 15, 19, 4);

    // Chest control panel
    ctx.fillStyle = "#172b3d";
    ctx.fillRect(x + 12, y + 22, 12, 9);

    // Animated chest lights
    ctx.shadowColor = "#35d8ff";
    ctx.shadowBlur = 8 + glowPulse * 5;

    ctx.fillStyle = "#35d8ff";
    ctx.fillRect(x + 14, y + 24, 3, 3);

    ctx.shadowColor = "#62e6a5";
    ctx.fillStyle = "#62e6a5";
    ctx.fillRect(x + 19, y + 24, 3, 3);

    ctx.shadowBlur = 0;

    // Arms
    ctx.fillStyle = "#e68a0c";

    ctx.fillRect(x, y + 17, 7, 16);
    ctx.fillRect(x + 29, y + 17, 7, 16);

    ctx.fillStyle = "#263c50";

    ctx.fillRect(x - 1, y + 30, 8, 5);
    ctx.fillRect(x + 29, y + 30, 8, 5);

    // Glowing shoulder lights
    ctx.save();

    ctx.shadowColor = "#64e8a2";
    ctx.shadowBlur = 8 + glowPulse * 6;

    ctx.fillStyle = "#64e8a2";

    ctx.beginPath();

    ctx.arc(x + 7, y + 17, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 29, y + 17, 2.5, 0, Math.PI * 2);

    ctx.fill();

    ctx.restore();

    // Helmet glow
    ctx.shadowColor = "#ffb52b";
    ctx.shadowBlur = 12 + glowPulse * 5;

    ctx.fillStyle = "#f5a623";

    ctx.beginPath();
    ctx.roundRect(x + 5, y, 26, 20, 7);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Helmet top
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(x + 11, y - 2, 14, 4);

    // Blue visor glow
    ctx.shadowColor = "#48d8ff";
    ctx.shadowBlur = 9 + glowPulse * 5;

    ctx.fillStyle = "#103b57";

    ctx.beginPath();
    ctx.roundRect(x + 8, y + 7, 20, 8, 3);
    ctx.fill();

    ctx.fillStyle = "#48d8ff";
    ctx.fillRect(x + 11, y + 9, 10, 2);

    ctx.fillStyle = "#d6f7ff";
    ctx.fillRect(x + 12, y + 8, 4, 1);

    ctx.shadowBlur = 0;

    // Helmet side details
    ctx.fillStyle = "#d97706";

    ctx.fillRect(x + 3, y + 7, 4, 8);
    ctx.fillRect(x + 29, y + 7, 4, 8);

    ctx.restore();
}