import * as THREE from 'three';

export class MeleeVFXSystem {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.effects = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  }

  // 1. 普通揮砍刀光
  playSlash(position, rotationY, colorHex = 0x38bdf8) {
    const geo = new THREE.RingGeometry(1.1, 2.4, 32, 1, -Math.PI * 0.4, Math.PI * 0.8);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uProgress: { value: 0 },
        uColor: { value: new THREE.Color(colorHex).multiplyScalar(1.8) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uProgress;
        uniform vec3 uColor;
        void main() {
          float angleMask = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.65, 1.0, vUv.x));
          float radialMask = smoothstep(0.1, 0.85, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
          float alpha = angleMask * radialMask * (1.0 - uProgress);
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(position).add(new THREE.Vector3(0, 1.1, 0));
    mesh.rotation.y = rotationY + Math.PI / 2;
    this.scene.add(mesh);

    this.effects.push({
      type: 'slash',
      mesh,
      elapsed: 0,
      duration: 0.22
    });
  }

  // 2. 飛行劍氣
  spawnSwordWave(position, direction, colorHex = 0xf59e0b) {
    const geo = new THREE.RingGeometry(0.8, 1.6, 24, 1, -Math.PI * 0.35, Math.PI * 0.7);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.6),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(position).add(new THREE.Vector3(0, 1.1, 0));
    mesh.lookAt(mesh.position.clone().add(direction));
    mesh.rotateY(-Math.PI / 2);
    this.scene.add(mesh);

    this.effects.push({
      type: 'wave',
      mesh,
      direction: direction.clone().normalize(),
      speed: 22,
      elapsed: 0,
      duration: 0.65
    });
  }

  // 3. 重擊地面震波 + 碎石爆發
  playGroundSlam(position, colorHex = 0xf43f5e) {
    const ringGeo = new THREE.RingGeometry(0.4, 0.9, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.8),
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(position.x, 0.08, position.z);
    this.scene.add(ring);

    // 碎石粒子
    const particles = [];
    const pGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const pMat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < 20; i++) {
      const p = new THREE.Mesh(pGeo, pMat);
      p.position.set(position.x, 0.2, position.z);
      const angle = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 6;
      this.scene.add(p);
      particles.push({
        mesh: p,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 5 + Math.random() * 5, Math.sin(angle) * spd)
      });
    }

    this.triggerShake(0.25, 0.2);
    this.effects.push({
      type: 'slam',
      mesh: ring,
      particles,
      elapsed: 0,
      duration: 0.45
    });
  }

  triggerShake(intensity, duration) {
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.elapsed += dt;
      const t = Math.min(fx.elapsed / fx.duration, 1);

      if (fx.type === 'slash') {
        fx.mesh.material.uniforms.uProgress.value = t;
        fx.mesh.rotation.y += dt * 12;
      } else if (fx.type === 'wave') {
        fx.mesh.position.addScaledVector(fx.direction, fx.speed * dt);
        fx.mesh.scale.setScalar(1 + t * 0.8);
        fx.mesh.material.opacity = 1 - t;
      } else if (fx.type === 'slam') {
        fx.mesh.scale.setScalar(1 + t * 8);
        fx.mesh.material.opacity = 1 - t;
        fx.particles.forEach((p) => {
          p.vel.y -= 20 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += dt * 8;
        });
      }

      if (t >= 1) {
        this.scene.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
        if (fx.particles) {
          fx.particles.forEach((p) => this.scene.remove(p.mesh));
          if (fx.particles[0]) {
            fx.particles[0].mesh.geometry.dispose();
            fx.particles[0].mesh.material.dispose();
          }
        }
        this.effects.splice(i, 1);
      }
    }
  }
}
