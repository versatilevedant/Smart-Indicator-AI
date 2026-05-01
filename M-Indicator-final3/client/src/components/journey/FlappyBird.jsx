/**
 * ============================================================
 *  FlappyBird.jsx — 2-Player Flappy Bird mini-game
 * ============================================================
 *
 *  Side-by-side birds racing through shared pipe pattern.
 *  Server-authoritative: client sends "flap" actions,
 *  server runs physics at ~60fps and broadcasts state.
 *  Client renders the game from server state.
 */
import { useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FaDove, FaCircle } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

/* ─── Constants (match server) ─── */
const W = 320;
const H = 480;
const BIRD_R = 14;
const PIPE_W = 44;
const GAP = 120;
const GROUND_H = 50;

/* ─── Helpers ─── */
const lerp = (a, b, t) => a + (b - a) * t;

export default function FlappyBird() {
  const gameState = useJourneyStore((s) => s.gameState);
  const gameAction = useJourneyStore((s) => s.gameAction);
  const user = useJourneyStore((s) => s.user);

  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const rafRef = useRef(null);
  const lastServerTime = useRef(Date.now());

  const userId = user?.id;
  const birds = gameState?.birds || {};
  const pipes = gameState?.pipes || [];
  const scores = gameState?.scores || {};
  const alive = gameState?.alive || {};
  const elapsed = gameState?.elapsed || 0;

  // Keep a mutable ref for smooth rendering
  useEffect(() => {
    stateRef.current = { birds, pipes, scores, alive, elapsed };
    lastServerTime.current = Date.now();
  }, [birds, pipes, scores, alive, elapsed]);

  /* ─── Flap handler ─── */
  const handleFlap = useCallback(() => {
    if (alive[userId] === false) return;
    gameAction({ type: 'flap' });
  }, [gameAction, userId, alive]);

  /* ─── Key & touch listeners ─── */
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleFlap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleFlap]);

  /* ─── Canvas render loop ─── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const playerIds = Object.keys(birds);
    const myId = userId;
    const opId = playerIds.find((id) => id !== myId) || null;

    function draw() {
      const st = stateRef.current;
      if (!st) { rafRef.current = requestAnimationFrame(draw); return; }

      ctx.clearRect(0, 0, W, H);

      /* Sky gradient */
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, '#1a1a2e');
      skyGrad.addColorStop(0.6, '#16213e');
      skyGrad.addColorStop(1, '#0f3460');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      /* Stars */
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      for (let i = 0; i < 30; i++) {
        const sx = (i * 97 + 13) % W;
        const sy = (i * 53 + 7) % (H - GROUND_H - 100);
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      /* Pipes */
      const pipeList = st.pipes || [];
      for (const pipe of pipeList) {
        const px = pipe.x;
        const topH = pipe.gapY;
        const botY = pipe.gapY + GAP;

        // Pipe body
        const pipeGrad = ctx.createLinearGradient(px, 0, px + PIPE_W, 0);
        pipeGrad.addColorStop(0, '#2ecc71');
        pipeGrad.addColorStop(0.5, '#27ae60');
        pipeGrad.addColorStop(1, '#1e8449');
        ctx.fillStyle = pipeGrad;

        // Top pipe
        ctx.fillRect(px, 0, PIPE_W, topH);
        // Top cap
        ctx.fillStyle = '#27ae60';
        ctx.fillRect(px - 3, topH - 20, PIPE_W + 6, 20);

        // Bottom pipe
        ctx.fillStyle = pipeGrad;
        ctx.fillRect(px, botY, PIPE_W, H - botY - GROUND_H);
        // Bottom cap
        ctx.fillStyle = '#27ae60';
        ctx.fillRect(px - 3, botY, PIPE_W + 6, 20);
      }

      /* Ground */
      ctx.fillStyle = '#2d1b0e';
      ctx.fillRect(0, H - GROUND_H, W, GROUND_H);
      ctx.fillStyle = '#4a7c59';
      ctx.fillRect(0, H - GROUND_H, W, 8);

      /* Draw birds */
      const drawBird = (bird, isMe, isAlive) => {
        if (!bird) return;
        const bx = bird.x;
        const by = bird.y;
        const color = isMe ? '#00d2ff' : '#ff6b6b';
        const outline = isMe ? '#0099cc' : '#cc4444';

        ctx.save();
        ctx.translate(bx, by);

        // Rotation based on velocity
        const angle = Math.min(Math.max((bird.vy || 0) * 0.04, -0.5), 1.2);
        ctx.rotate(angle);

        if (!isAlive) ctx.globalAlpha = 0.4;

        // Body
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, BIRD_R, BIRD_R * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Eye
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(6, -4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(7.5, -4, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Beak
        ctx.fillStyle = '#f39c12';
        ctx.beginPath();
        ctx.moveTo(BIRD_R - 2, -2);
        ctx.lineTo(BIRD_R + 8, 2);
        ctx.lineTo(BIRD_R - 2, 5);
        ctx.closePath();
        ctx.fill();

        // Wing
        ctx.fillStyle = isMe ? '#33e0ff' : '#ff8888';
        ctx.beginPath();
        ctx.ellipse(-4, 3, 8, 5, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      // Draw opponent first (behind), then me (front)
      if (opId && st.birds[opId]) {
        drawBird(st.birds[opId], false, st.alive?.[opId] !== false);
      }
      if (myId && st.birds[myId]) {
        drawBird(st.birds[myId], true, st.alive?.[myId] !== false);
      }

      /* Score HUD */
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'left';
      const myScore = st.scores?.[myId] || 0;
      const opScore = opId ? (st.scores?.[opId] || 0) : 0;

      // My score
      ctx.fillStyle = '#00d2ff';
      ctx.fillText(`You: ${myScore}`, 10, 28);

      // Opponent score
      if (opId) {
        ctx.fillStyle = '#ff6b6b';
        ctx.textAlign = 'right';
        ctx.fillText(`Bot: ${opScore}`, W - 10, 28);
      }

      /* "Tap to flap" prompt */
      if (st.alive?.[myId] !== false) {
        ctx.textAlign = 'center';
        ctx.font = '11px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillText('TAP / SPACE to flap', W / 2, H - GROUND_H - 10);
      }

      /* Dead overlay */
      if (st.alive?.[myId] === false) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillStyle = '#ff6b6b';
        ctx.fillText('You crashed!', W / 2, H / 2 - 10);
        ctx.font = '14px sans-serif';
        ctx.fillStyle = '#ffffff99';
        ctx.fillText('Waiting for opponent…', W / 2, H / 2 + 18);
      }

      rafRef.current = requestAnimationFrame(draw);
    }

    draw();
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [userId]);

  return (
    <div className="flex flex-col items-center gap-2 p-3">
      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-[320px]">
        <div className="flex items-center gap-1.5">
          <span className="text-lg"><FaDove /></span>
          <span className="text-white font-bold text-sm">Flappy Bird</span>
        </div>
        <div className="text-xs text-white/50">
          {alive[userId] !== false ? <><FaCircle className="inline text-green-400 text-[8px] mr-1" />Flying</> : <><FaCircle className="inline text-red-400 text-[8px] mr-1" />Crashed</>}
        </div>
      </div>

      {/* Canvas */}
      <motion.canvas
        ref={canvasRef}
        width={W}
        height={H}
        onClick={handleFlap}
        onTouchStart={(e) => { e.preventDefault(); handleFlap(); }}
        className="rounded-xl border-2 border-white/20 cursor-pointer shadow-2xl"
        style={{ maxWidth: '100%', touchAction: 'none' }}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
      />

      {/* Scores bar */}
      <div className="flex gap-3 w-full max-w-[320px]">
        <div className="flex-1 bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-2 text-center">
          <div className="text-[10px] text-cyan-300/60 uppercase tracking-wider">You</div>
          <div className="text-lg font-black text-cyan-300">{scores[userId] || 0}</div>
        </div>
        {Object.keys(scores).filter(k => k !== userId).map(opId => (
          <div key={opId} className="flex-1 bg-red-500/10 border border-red-500/30 rounded-lg p-2 text-center">
            <div className="text-[10px] text-red-300/60 uppercase tracking-wider">Opponent</div>
            <div className="text-lg font-black text-red-300">{scores[opId] || 0}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
