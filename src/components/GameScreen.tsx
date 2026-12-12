/**
 * GameScreen — the in-game canvas experience.
 *
 * Host: runs the Matter.js simulation authoritatively, steps physics each frame,
 * broadcasts state snapshots, resolves rounds, and ends matches.
 * Client: renders authoritative snapshots received from the host, and submits
 * flick inputs on its turn.
 *
 * Turn-based: players alternate flicks. After both players have flicked and both
 * erasers come to rest, the eraser closest to the arena center wins the round
 * (knocking an opponent off the desk loses the round instantly). First to
 * WIN_ROUNDS wins the match.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { useGameStore } from '@/store/useGameStore';
import { PhysicsEngine } from '@/game/engine/physicsEngine';
import { ArenaRenderer } from '@/game/rendering/arenaRenderer';
import { FlickControls } from '@/game/controls/flickControls';
import { flick as flickMsg, hello, levelSelect } from '@/multiplayer/protocol';
import { makeSnapshot } from '@/multiplayer/synchronization';
import { WIN_ROUNDS, type ArenaConfig } from '@/types/game';
import type { EraserPeer } from '@/multiplayer/peer';
import type { GameSynchronizer } from '@/multiplayer/synchronization';

interface GameScreenProps {
  level: ArenaConfig;
  role: 'host' | 'client';
  peer: EraserPeer;
  sync: GameSynchronizer;
  snapshot: React.MutableRefObject<any>;
  profile: { name: string; color: string; skinId: string };
  opponentName: string;
  onMatchEnd: (winner: 'local' | 'remote' | null) => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  level,
  role,
  peer,
  sync,
  snapshot,
  profile,
  opponentName,
  onMatchEnd,
}) => {
  const {
    turn,
    setTurn,
    round,
    setRound,
    scores,
    setScores,
    matchWinner,
    setMatchWinner,
  } = useGameStore();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef<PhysicsEngine | null>(null);
  const rendererRef = useRef<ArenaRenderer | null>(null);
  const controlsRef = useRef<FlickControls | null>(null);
  const animRef = useRef<number | null>(null);

  const [paused, setPaused] = useState(false);
  const [power, setPower] = useState(0);
  const [aiming, setAiming] = useState(false);

  // Host-only round tracking
  const roundFlicksRef = useRef({ local: false, remote: false });
  const roundScoringRef = useRef(false);

  const localFlicksRef = useRef(0);
  const remoteFlicksRef = useRef(0);

  const remoteColor = '#f472b6';

  // ---- Initialize engine / renderer / controls ----
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rend = new ArenaRenderer(canvas);
    rend.resize(level.width, level.height);
    rendererRef.current = rend;

    if (role === 'host') {
      const eng = new PhysicsEngine(level);
      physicsRef.current = eng;
      const margin = 60;
      eng.addEraser('eraser-local', margin + 40, level.height / 2, profile.color);
      eng.addEraser('eraser-remote', level.width - margin - 40, level.height / 2, remoteColor);

      // Host broadcasts authoritative state each frame.
      sync.startBroadcast(() =>
        makeSnapshot(
          eng.getAllEraserBodies().map((b) => ({
            id: String(b.id),
            x: b.position.x,
            y: b.position.y,
            angle: b.angle,
            vx: b.velocity.x,
            vy: b.velocity.y,
            angularVelocity: b.angularVelocity,
            sleeping: b.isSleeping,
            skin: 'classic',
            color: String(b.id) === 'eraser-local' ? profile.color : remoteColor,
            owner: String(b.id) === 'eraser-local' ? 'local' : 'remote',
          })),
          turn,
          round,
          scores,
          null,
          null
        )
      );

      // Announce match to client.
      peer.send(hello('local', profile.name, profile.color, 'classic', 'player-local'));
      peer.send(levelSelect(level.id));
    } else {
      // Client: just announce itself; host is authoritative.
      peer.send(hello('client', profile.name, profile.color, 'classic', 'player-remote'));
      peer.send(levelSelect(level.id));
    }

    // Flick input
    const ctrl = new FlickControls(canvas);
    controlsRef.current = ctrl;
    ctrl.onStartFlick((_id, x, y) => {
      if (turn !== 'local' || paused) return;
      ctrl.setActiveEraserId('eraser-local');
      setAiming(true);
    });
    ctrl.onFlickMove((x, y) => {
      if (turn !== 'local' || paused) return;
      const g = ctrl.getGesture();
      const dx = g.start.x - x;
      const dy = g.start.y - y;
      const dist = Math.hypot(dx, dy);
      setPower(Math.min(dist / 160, 1));
    });
    ctrl.onFlickEnd((impulse, torque, _power) => {
      setAiming(false);
      setPower(0);
      if (turn !== 'local' || paused) return;

      if (role === 'host') {
        localFlicksRef.current += 1;
        roundFlicksRef.current.local = true;
        physicsRef.current?.applyImpulse('eraser-local', impulse.x * 0.9, impulse.y * 0.9, torque * 0.9);
      } else {
        localFlicksRef.current += 1;
        roundFlicksRef.current.local = true;
      }
      peer.send(flickMsg('eraser-local', impulse.x, impulse.y, torque, Date.now()));
      setTurn('remote');
    });

    return () => {
      ctrl.destroy();
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (role === 'host') physicsRef.current?.destroy();
    };
  }, []); // mount once

  // ---- Host: run physics + render + resolve rounds ----
  useEffect(() => {
    if (role !== 'host') return;
    const eng = physicsRef.current;
    const rend = rendererRef.current;
    if (!eng || !rend) return;

    let rafId: number | null = null;
    let dirty = true; // redraw at least once

    const tick = () => {
      if (paused || matchWinner) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const bodies = eng.getAllEraserBodies();
      const anyMoving = bodies.some((b) => !b.isSleeping);
      const gest = controlsRef.current?.getGesture();
      const aiming = gest && gest.active && turn === 'local';

      if (anyMoving || dirty || aiming) {
        eng.step();

        rend.clear();
        rend.drawSurface('#cbd5e1');
        rend.drawObstacles(
          level.obstacles.map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, angle: o.angle || 0 }))
        );
        rend.drawErasers(
          bodies.map((b) => ({
            id: String(b.id),
            x: b.position.x,
            y: b.position.y,
            angle: b.angle,
            skin: 'classic',
            color: String(b.id) === 'eraser-local' ? profile.color : remoteColor,
            owner: String(b.id) === 'eraser-local' ? 'local' : 'remote',
            sleeping: b.isSleeping,
          }))
        );

        if (aiming) {
          rend.drawAim(gest.start, gest.current, power);
        }

        dirty = false;
      }

      // Round resolution: both flicked + both sleeping => score
      if (
        !roundScoringRef.current &&
        roundFlicksRef.current.local &&
        roundFlicksRef.current.remote
      ) {
        const localBody = eng.getBody('eraser-local');
        const remoteBody = eng.getBody('eraser-remote');
        if (localBody && remoteBody && localBody.isSleeping && remoteBody.isSleeping) {
          resolveRound(localBody, remoteBody);
        }
      }

      // Keep looping only while something is moving/aiming; otherwise sleep the RAF
      if (anyMoving || aiming || paused) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    rafId = requestAnimationFrame(tick);

    // Restart loop when a flick happens or turn changes
    const restart = () => {
      dirty = true;
      if (!rafId && !paused && !matchWinner) rafId = requestAnimationFrame(tick);
    };

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      controlsRef.current?.onFlickEnd?.(() => {}); // no-op, kept for cleanup safety
    };
  }, [role, paused, matchWinner, turn, round, scores, level, profile.color, power]);

  // ---- Client: render from authoritative snapshot ----
  useEffect(() => {
    if (role !== 'client') return;
    const rend = rendererRef.current;
    if (!rend) return;

    const tick = () => {
      if (paused || matchWinner) {
        animRef.current = requestAnimationFrame(tick);
        return;
      }
      const snap = snapshot.current;
      rend.clear();
      rend.drawSurface('#cbd5e1');
      rend.drawObstacles(
        level.obstacles.map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, angle: o.angle || 0 }))
      );
      if (snap && snap.erasers) {
        rend.drawErasers(
          snap.erasers.map((e: any) => ({
            id: e.id,
            x: e.x,
            y: e.y,
            angle: e.angle,
            skin: e.skin,
            color: e.color,
            owner: e.owner,
            sleeping: e.sleeping,
          }))
        );
      }

      const g = controlsRef.current?.getGesture();
      if (g && g.active && turn === 'local') {
        rend.drawAim(g.start, g.current, power);
      }

      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [role, paused, matchWinner, turn, round, scores, level, profile.color, power]);

  const resolveRound = useCallback(
    (localBody: any, remoteBody: any) => {
      roundScoringRef.current = true;
      const cx = level.width / 2;
      const cy = level.height / 2;
      const offDesk = (b: any) => b.position.x < 0 || b.position.x > level.width || b.position.y < 0 || b.position.y > level.height;

      let winner: 'local' | 'remote' | null = null;
      if (offDesk(localBody)) winner = 'remote';
      else if (offDesk(remoteBody)) winner = 'local';
      else {
        const dL = Math.hypot(localBody.position.x - cx, localBody.position.y - cy);
        const dR = Math.hypot(remoteBody.position.x - cx, remoteBody.position.y - cy);
        winner = dL < dR ? 'local' : 'remote';
      }

      const nextScores = {
        local: scores.local + (winner === 'local' ? 1 : 0),
        remote: scores.remote + (winner === 'remote' ? 1 : 0),
      };
      setScores(nextScores);

      // Broadcast to client
      sync.broadcastRoundEnd(winner, nextScores, round);

      // Match over?
      if (nextScores.local >= WIN_ROUNDS || nextScores.remote >= WIN_ROUNDS) {
        setMatchWinner(nextScores.local >= WIN_ROUNDS ? 'local' : 'remote');
        onMatchEnd(nextScores.local >= WIN_ROUNDS ? 'local' : 'remote');
        return;
      }

      setRound(round + 1);
      setTurn(winner === 'local' ? 'remote' : 'local');
      roundFlicksRef.current = { local: false, remote: false };

      // Allow scoring again next round after a brief settle
      setTimeout(() => {
        roundScoringRef.current = false;
      }, 600);
    },
    [level, scores, round, setScores, setRound, setTurn, setMatchWinner, sync, onMatchEnd]
  );

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100vh', bgcolor: '#0f172a', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <canvas
        ref={canvasRef}
        width={level.width}
        height={level.height}
        style={{
          display: 'block',
          width: '100vw',
          height: '100vh',
          maxWidth: 'none',
          maxHeight: 'none',
          objectFit: 'contain',
          background: '#0f172a',
        }}
      />
    </Box>
  );
};
