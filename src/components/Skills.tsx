"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { usePerformance } from "@/context/PerformanceContext";
import TechText from "./TechText";

const SKILLS = [
  { category: "Languages", items: ["Python", "TypeScript", "C++", "SQL"] },
  { category: "AI / ML", items: ["PyTorch", "TensorFlow", "Scikit-Learn", "Computer Vision", "NLP", "Ollama"] },
  { category: "Web & Systems", items: ["Next.js", "React", "Node.js", "Tailwind CSS"] },
  { category: "Tools & Cloud", items: ["Git", "Docker", "AWS", "Linux"] },
];

export default function Skills() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const { tier } = usePerformance();
  const isLowEnd = tier === "low";

  return (
    <section id="skills" className="relative z-20 bg-transparent pt-16 pb-16 md:pt-24 md:pb-32 px-6 md:px-12 lg:px-24 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-16"
        >
          <div className="hidden sm:block">
            <TechText
              text="Technical Arsenal"
              fontWeight={700}
              fontSize={68}
              reveal="letter"
              dashLength={4}
              dashGap={2}
              specks={15}
              color="#ffffff"
              accentColor="#ffffff"
              letterSpacing={-0.03}
              reach={200}
              strokeWidth={1.5}
              speed={1}
              lineStyle="dashed"
              selection
              labels
              draggable
              sweep
              align="left"
            />
          </div>
          <h3 className="sm:hidden text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Technical Arsenal
          </h3>

        </motion.div>


        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8 relative"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {SKILLS.map((skillGroup, idx) => (
            <motion.div
              key={skillGroup.category}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, delay: idx * 0.1, ease: "easeOut" }}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="relative p-8 rounded-3xl cursor-default group z-10"
            >
              {hoveredIdx === idx && (
                <motion.span
                  layoutId="skills-hover-droplet"
                  className={`absolute inset-0 rounded-3xl -z-10 ${isLowEnd ? 'bg-white/10' : ''}`}
                  style={isLowEnd ? {} : {
                    background: "linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.02) 100%)",
                    backdropFilter: "blur(16px)",
                    WebkitBackdropFilter: "blur(16px)",
                    boxShadow: "inset 0px 2px 4px rgba(255,255,255,0.3), inset 0px -4px 8px rgba(0,0,0,0.1), 0px 8px 24px rgba(0,0,0,0.4)",
                    border: "1px solid rgba(255,255,255,0.1)",
                  }}
                  transition={isLowEnd ? { duration: 0.2 } : { type: "spring", bounce: 0.25, duration: 0.6 }}
                />
              )}

              {/* Default background that fades out when the fluid glass droplet slides behind it */}
              <div className={`absolute inset-0 border border-white/10 rounded-3xl -z-20 transition-opacity duration-500 ${isLowEnd ? 'bg-[#222]' : 'bg-white/5'} ${hoveredIdx === idx ? 'opacity-0' : 'opacity-100'}`} />

              <h4 className={`text-2xl font-semibold text-emerald-400 mb-8 group-hover:text-white transition-colors duration-500 ${isLowEnd ? '' : 'drop-shadow-md'}`}>{skillGroup.category}</h4>
              <ul className="grid grid-cols-2 gap-4 relative z-10">
                {skillGroup.items.map((skill) => (
                  <li key={skill} className="text-gray-400 flex items-center gap-3 text-sm group/item">
                    <span className={`w-1.5 h-1.5 rounded-full bg-blue-400 group-hover:bg-emerald-400 group-hover:scale-150 transition-all duration-500 ${isLowEnd ? '' : 'group-hover:shadow-[0_0_10px_#34d399]'}`} />
                    <span className="group-hover/item:text-white transition-colors">{skill}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
