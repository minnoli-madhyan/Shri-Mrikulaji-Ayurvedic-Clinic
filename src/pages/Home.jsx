// src/pages/Home.jsx
import React from "react";
import Hero from "../components/Hero";
import Services from "../components/Services";
import FounderBand from "../components/FounderBand";
import PrakritiBand from "../components/PrakritiBand";
import AboutAyurveda from "../components/AboutAyurveda";
import AyurvedicPrincipals from "../components/AyurvedicPrincipals";
import Testimonials from "../components/Testimonials";
import ContactCTA from "../components/ContactCTA";
import ProcessSteps from "../components/ProcessSteps";
import FaqSection from "../components/FaqSection";

// Order follows theme D2: what we treat and who treats you come first
const Home = () => {
  return (
    <>
      <Hero />
      <Services />
      <FounderBand />
      <ProcessSteps />
      <PrakritiBand />
      <Testimonials />
      <AboutAyurveda />
      <AyurvedicPrincipals />
      <FaqSection />
      <ContactCTA />
    </>
  );
};

export default Home;
