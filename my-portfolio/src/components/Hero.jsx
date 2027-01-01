import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { HERO_RUNWAY_VH } from "../config";

export default function Hero() {
  const ref = useRef(null);

  // 0 when the hero starts scrolling, 1 when its runway ends.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  // Text fades and drifts up as you begin to approach the moon
  const opacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 0.3], [0, -80]);

  // The moon fills the screen, then whites out into the About section
  const moonlight = useTransform(scrollYProgress, [0.72, 0.96], [0, 1]);

  return (
    <section
      id="home"
      ref={ref}
      className="hero-runway"
      style={{ height: `${HERO_RUNWAY_VH * 100}vh` }}
    >
      <div className="hero-stage">
        <motion.div className="moonlight" style={{ opacity: moonlight }} />

        <div className="container" style={{ position: "relative", zIndex: 1 }}>
          <motion.div className="hero-copy" style={{ opacity, y }}>
            <p className="label">00 / Initialize</p>
            <h1 className="hero-name">
              <span>Richmond</span>
              <span>Ajias</span>
            </h1>
            <p className="hero-role">
              Computer engineer. I design the hardware and write the software
              that makes it think.
            </p>
            <a href="#projects" className="btn btn-primary">
              See my projects
            </a>
          </motion.div>
        </div>

        <motion.div className="scroll-hint label" style={{ opacity }}>
          Scroll to approach the moon
        </motion.div>
      </div>
    </section>
  );
}
