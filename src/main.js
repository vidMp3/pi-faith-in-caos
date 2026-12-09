import './style.css';

document.addEventListener('DOMContentLoaded', () => {
      const posterCard = document.getElementById('posterCard');
      const cursorDot = document.getElementById('cursorDot');
      const cursorFollower = document.getElementById('cursorFollower');

      // map(): convierte un valor de un rango a otro
      function map(valor, inMin, inMax, outMin, outMax) {
        const t = (valor - inMin) / (inMax - inMin);
        return outMin + t * (outMax - outMin);
      }

      // ── Concepto: "faith in chaos" ─────────────────────────────────
      // El caos (dígitos, aura) va al revés, lejos y nervioso: se agita con la VELOCIDAD del mouse.
      // La fe (π, texto) sigue al mouse de frente, con cof alto: llega rápido y se queda firme.
      // range: px que se mueve con el mouse · cof: fracción del camino por frame · rot: grados
      // jitter: px de temblor que el caos añade según qué tan rápido mueves el mouse
      const LAYERS = [
        { el: document.getElementById('layer0'), z: -60, scale: 1.1, range: -34, cof: 0.03, rot: 6,  jitter: 7 }, // dígitos: el caos, al revés
        { el: document.getElementById('layer1'), z: -25, scale: 1,   range: 20,  cof: 0.05, rot: 28, jitter: 4 }, // aura + espiral: gira, desordenada
        { el: document.getElementById('layer2'), z: 30,  scale: 1,   range: 12,  cof: 0.18, rot: 0,  jitter: 0 }, // símbolo π: la fe, casi quieta
        { el: document.getElementById('layer3'), z: 75,  scale: 1,   range: 30,  cof: 0.14, rot: 0,  jitter: 0 }, // tipografía: firme
        { el: document.getElementById('layer4'), z: 110, scale: 1,   range: 56,  cof: 0.16, rot: 0,  jitter: 0 }  // brillo: lo más cerca
      ];
      LAYERS.forEach((layer) => { layer.x = 0; layer.y = 0; layer.r = 0; });

      const CHAOS_GAIN = 0.02;   // velocidad del mouse (px/frame) -> nivel de caos
      const CHAOS_COF = 0.06;    // el caos sube y se calma con suavidad
      let chaos = 0;             // 0 = calma, 1 = caos total
      let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

      const TILT = 22;          // grados máximos que se inclina el póster
      const TILT_COF = 0.08;
      const FOLLOWER_COF = 0.15;

      let isSpinning = false;

      // Leer en el evento: solo se guardan datos
      const pointerData = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      const normalizedPointer = { x: 0, y: 0 };
      const follower = { x: pointerData.x, y: pointerData.y, scale: 1 };
      let hoveringPoster = false;
      let currentTiltX = 0, currentTiltY = 0;

      window.addEventListener('pointermove', (e) => {
        pointerData.x = e.clientX;
        pointerData.y = e.clientY;
        // Normalizado: -1 a 1, centro en 0, +1 arriba
        normalizedPointer.x = (pointerData.x / window.innerWidth) * 2 - 1;
        normalizedPointer.y = -(pointerData.y / window.innerHeight) * 2 + 1;
        document.body.classList.toggle('cursor-on', e.pointerType === 'mouse');
      });
      document.documentElement.addEventListener('pointerleave', () => document.body.classList.remove('cursor-on'));
      posterCard.addEventListener('pointerenter', () => { hoveringPoster = true; });
      posterCard.addEventListener('pointerleave', () => { hoveringPoster = false; });

      // Animar en el loop: mapear + suavizar + dibujar, una vez por frame
      function animate() {
        // Cursor: el punto va exacto; el círculo lo sigue con interpolación y crece sobre el póster
        cursorDot.style.transform = `translate3d(${pointerData.x}px, ${pointerData.y}px, 0)`;
        follower.x += (pointerData.x - follower.x) * FOLLOWER_COF;
        follower.y += (pointerData.y - follower.y) * FOLLOWER_COF;
        follower.scale += ((hoveringPoster ? 1.8 : 1) - follower.scale) * FOLLOWER_COF;
        cursorFollower.style.transform =
          `translate3d(${follower.x.toFixed(1)}px, ${follower.y.toFixed(1)}px, 0) scale(${follower.scale.toFixed(3)})`;

        // Caos: velocidad del mouse en este frame, suavizada y limitada a 0-1
        const speed = Math.hypot(pointerData.x - lastPointer.x, pointerData.y - lastPointer.y);
        lastPointer = { x: pointerData.x, y: pointerData.y };
        chaos += (Math.min(speed * CHAOS_GAIN, 1) - chaos) * CHAOS_COF;

        if (!isSpinning) {
          // Póster completo: se inclina hacia el mouse
          const targetTiltX = map(normalizedPointer.y, -1, 1, -TILT, TILT);
          const targetTiltY = map(normalizedPointer.x, -1, 1, -TILT, TILT);
          currentTiltX += (targetTiltX - currentTiltX) * TILT_COF;
          currentTiltY += (targetTiltY - currentTiltY) * TILT_COF;
          posterCard.style.transform = `rotateX(${currentTiltX.toFixed(2)}deg) rotateY(${currentTiltY.toFixed(2)}deg)`;
        }

        // Capas: cada una con su rango, su rotación y su propio cof (overlap)
        LAYERS.forEach((layer) => {
          if (!layer.el) return;
          const targetX = map(normalizedPointer.x, -1, 1, -layer.range, layer.range);
          const targetY = map(normalizedPointer.y, -1, 1, layer.range, -layer.range); // en pantalla, y crece hacia abajo
          const targetR = map(normalizedPointer.x, -1, 1, -layer.rot, layer.rot);
          layer.x += (targetX - layer.x) * layer.cof;
          layer.y += (targetY - layer.y) * layer.cof;
          layer.r += (targetR - layer.r) * layer.cof;
          const shakeX = (Math.random() - 0.5) * 2 * layer.jitter * chaos;
          const shakeY = (Math.random() - 0.5) * 2 * layer.jitter * chaos;
          layer.el.style.transform =
            `translate3d(${(layer.x + shakeX).toFixed(1)}px, ${(layer.y + shakeY).toFixed(1)}px, ${layer.z}px) rotate(${layer.r.toFixed(2)}deg) scale(${layer.scale})`;
        });

        requestAnimationFrame(animate);
      }

      // Giro 360° al hacer clic
      posterCard.addEventListener('click', () => {
        if (isSpinning) return;
        isSpinning = true;

        posterCard.style.transform = '';
        posterCard.classList.add('spinning-360');

        setTimeout(() => {
          posterCard.classList.remove('spinning-360');
          isSpinning = false;
        }, 1400);
      });

      // Lluvia de Números Pi en Canvas de Fondo
      const canvas = document.getElementById('piCanvas');
      const ctx = canvas.getContext('2d');
      const piDigits = "3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679";
      
      let width, height, columns, drops;

      function resizeCanvas() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        columns = Math.floor(width / 14);
        drops = Array(columns).fill(1).map(() => Math.random() * -50);
      }

      function drawMatrix() {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(0, 0, width, height);

        ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
        ctx.font = '12px Space Mono, monospace';

        for (let i = 0; i < drops.length; i++) {
          const char = piDigits[Math.floor(Math.random() * piDigits.length)];
          const x = i * 16;
          const y = drops[i] * 16;

          ctx.fillText(char, x, y);

          if (y > height && Math.random() > 0.975) {
            drops[i] = 0;
          }
          drops[i]++;
        }
      }

      window.addEventListener('resize', resizeCanvas);
      resizeCanvas();
      setInterval(drawMatrix, 45);

      animate();
    });
