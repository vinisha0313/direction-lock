const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const startButton = document.getElementById("start-button");

let player = {
    x: 280,
    y: 180,
    size: 30,
    color: "#00e5ff"
};

function drawPlayer() {
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.size, player.size);
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPlayer();
}

startButton.addEventListener("click", function () {
    drawGame();
});
document.addEventListener("keydown", function (event) {
    const speed = 10;

    if (event.key === "ArrowUp") {
        player.y -= speed;
    } 
    else if (event.key === "ArrowDown") {
        player.y += speed;
    } 
    else if (event.key === "ArrowLeft") {
        player.x -= speed;
    } 
    else if (event.key === "ArrowRight") {
        player.x += speed;
    }

    player.x = Math.max(0, Math.min(canvas.width - player.size, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.size, player.y));

    drawGame();
});