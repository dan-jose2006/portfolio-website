"use client";

import { useState } from "react";
import Image from "next/image";
import ScrollyCanvas from "@/components/ScrollyCanvas";
import About from "@/components/About";
import Skills from "@/components/Skills";
import Projects from "@/components/Projects";
import Navbar from "@/components/Navbar";
import Experience from "@/components/Experience";
import Education from "@/components/Education";
import Achievements from "@/components/Achievements";
import Certifications, { CertType } from "@/components/Certifications";
import Contact from "@/components/Contact";
import Modal from "@/components/Modal";
import ChatBot from "@/components/ChatBot";

export default function Home() {
  const [activeCert, setActiveCert] = useState<CertType | null>(null);
  const [certError, setCertError] = useState(false);

  return (
    <main className="bg-transparent min-h-screen w-full max-w-full selection:bg-emerald-400 selection:text-[#121212]">
      {/* Top Navigation */}
      <Navbar />

      {/* Scroll-Linked Animation Section */}
      <ScrollyCanvas />

      {/* About Section */}
      <About />

      {/* Skills Section */}
      <Skills />

      {/* Experience Section */}
      <Experience onShowCertificate={(type) => {
        setCertError(false);
        setActiveCert(type);
      }} />

      {/* Education Section */}
      <Education />

      {/* Achievements Section */}
      <Achievements onShowCertificate={(type) => {
        setCertError(false);
        setActiveCert(type);
      }} />

      {/* Professional Certifications Section */}
      <Certifications onShowCertificate={(type) => {
        setCertError(false);
        setActiveCert(type);
      }} />

      {/* Projects Grid Section */}
      <div id="projects">
        <Projects />
      </div>

      {/* Contact Section at the Bottom */}
      <Contact />

      {/* Certificate Modal */}
      <Modal isOpen={activeCert !== null} onClose={() => setActiveCert(null)}>
        <div className="p-2 w-full">
          {!certError && activeCert ? (
            <div className="relative w-full h-[50vh] sm:h-[65vh] md:h-[75vh] lg:h-[80vh]">
              <Image
                src={
                  activeCert === 'lnt' ? "/certificate.png" : 
                  activeCert === 'christ' ? "/christ-certificate.jpeg" :
                  activeCert === 'yesummit-2025' ? "/yesummit-2025-v2.jpeg" :
                  activeCert === 'unlox-hackathon' ? "/unlox-hackathon.jpeg" :
                  activeCert === 'promptwars' ? "/promptwars-certificate.png" :
                  activeCert === 'aws-cloud' ? "/aws-cloud-certificate.png" :
                  activeCert === 'lnt-frontend' ? "/lnt-frontend-certificate.png" :
                  activeCert === 'infosys-se' ? "/infosys-se-certificate.png" :
                  "/yesummit-2026-v2.jpeg"
                }
                alt={
                  activeCert === 'unlox-hackathon' ? "Unlox Hackathon Trophy" : 
                  activeCert === 'promptwars' ? "PromptWars Certificate" :
                  activeCert === 'aws-cloud' ? "AWS Academy Graduate Certificate" :
                  activeCert === 'lnt-frontend' ? "L&T EduTech Front End Developer Certificate" :
                  activeCert === 'infosys-se' ? "Infosys Springboard Software Engineering Certificate" :
                  `${activeCert} Certificate`
                }
                fill
                className="object-contain rounded-xl"
                onError={() => setCertError(true)}
              />
            </div>
          ) : (
            <div className="p-12 text-center bg-white/5 rounded-xl border border-white/10">
              <p className="text-white text-lg font-medium mb-2">Certificate Image Not Found</p>
              <p className="text-white/60">
                Please place your certificate image in the <code className="text-white/80">public</code> folder and name it{" "}
                <strong className="text-white">
                  {activeCert === 'lnt' ? "certificate.png" :
                   activeCert === 'christ' ? "christ-certificate.jpeg" :
                   activeCert === 'yesummit-2025' ? "yesummit-2025-v2.jpeg" :
                   activeCert === 'unlox-hackathon' ? "unlox-hackathon.jpeg" :
                   activeCert === 'promptwars' ? "promptwars-certificate.png" :
                   activeCert === 'aws-cloud' ? "aws-cloud-certificate.png" :
                   activeCert === 'lnt-frontend' ? "lnt-frontend-certificate.png" :
                   activeCert === 'infosys-se' ? "infosys-se-certificate.png" :
                   "yesummit-2026-v2.jpeg"}
                </strong>{" "}
                to see it here.
              </p>
            </div>
          )}
        </div>
      </Modal>

      {/* AI Assistant */}
      <ChatBot />

    </main>
  );
}
