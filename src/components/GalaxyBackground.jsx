import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** Starfield + a soft galaxy glow behind the flower. */
export default function GalaxyBackground({ count = 3200 }) {
  const matRef = useRef()
  const [stars] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const c1 = new THREE.Color('#ffffff')
    const c2 = new THREE.Color('#ffd6d6')
    const c3 = new THREE.Color('#c9d7ff')
    for (let i = 0; i < count; i++) {
      const u = Math.random(), v = Math.random()
      const theta = 2 * Math.PI * u
      const phi = Math.acos(2 * v - 1)
      const r = 60 + Math.random() * 80
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.7 + 2
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
      const t = Math.random()
      const c = t < 0.6 ? c1 : t < 0.82 ? c2 : c3
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
      seed[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1))
    return [g]
  }, [count])

  const starMat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPx: { value: Math.min(window.devicePixelRatio, 2) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    vertexShader: `
      attribute float seed;
      uniform float uTime, uPx;
      varying vec3 vColor;
      varying float vTw;
      void main() {
        vColor = color;
        vTw = 0.55 + 0.45 * sin(uTime * (0.6 + seed * 1.8) + seed * 60.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (0.8 + seed * 2.2) * uPx * (90.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * vTw;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  }), [])

  useFrame((_, dt) => { starMat.uniforms.uTime.value += dt })

  const nebula = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const g = c.getContext('2d')
    g.fillStyle = '#000'
    g.fillRect(0, 0, 512, 512)
    const grad = g.createRadialGradient(256, 256, 20, 256, 256, 256)
    grad.addColorStop(0, 'rgba(255,70,90,0.24)')
    grad.addColorStop(0.25, 'rgba(160,40,90,0.18)')
    grad.addColorStop(0.5, 'rgba(80,30,140,0.13)')
    grad.addColorStop(0.8, 'rgba(20,10,60,0.05)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 512, 512)
    g.save()
    g.translate(256, 256)
    g.rotate(-0.45)
    const band = g.createLinearGradient(0, -120, 0, 120)
    band.addColorStop(0, 'rgba(0,0,0,0)')
    band.addColorStop(0.45, 'rgba(170,120,255,0.08)')
    band.addColorStop(0.5, 'rgba(255,180,200,0.10)')
    band.addColorStop(0.55, 'rgba(170,120,255,0.08)')
    band.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = band
    g.fillRect(-320, -120, 640, 240)
    g.restore()
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  const nebula2 = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128)
    grad.addColorStop(0, 'rgba(255,100,100,0.18)')
    grad.addColorStop(0.4, 'rgba(120,40,120,0.10)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])

  return (
    <group>
      <points geometry={stars} material={starMat} frustumCulled={false} />
      <sprite position={[-18, 18, -35]} scale={[55, 35, 1]}>
        <spriteMaterial map={nebula} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} toneMapped={false} />
      </sprite>
      <sprite position={[25, 10, -45]} scale={[35, 22, 1]}>
        <spriteMaterial map={nebula2} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.7} toneMapped={false} />
      </sprite>
    </group>
  )
}
