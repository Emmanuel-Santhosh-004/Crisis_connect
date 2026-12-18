import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DEFAULT_SLIDES = [
  {
    src: "/images/slide-1.jpg",
    tag: "FLOOD & DISASTER RESPONSE",
    title: "National Disaster Response Force & Field Operations",
    caption: "Floating response and signal units coordinating flood monitoring, evacuation, and emergency rescue."
  },
  {
    src: "/images/slide-2.jpg",
    tag: "EMERGENCY SHELTER",
    title: "Red Cross & Volunteer Shelter Coordination",
    caption: "Trained volunteers organizing emergency shelter beds, family check-ins, and immediate care."
  },
  {
    src: "/images/slide-3.jpg",
    tag: "DISASTER RELIEF CAMP",
    title: "Temporary Emergency Shelters & Camp Logistics",
    caption: "Rapidly deployed relief tents and safe community encampments supporting displaced households."
  },
  {
    src: "/images/slide-4.jpg",
    tag: "FLOOD RESCUE",
    title: "Swiftwater Rescue & Boat Evacuation Teams",
    caption: "Equipped rescue crews deploying inflatable boats to evacuate stranded residents through floodwaters."
  },
  {
    src: "/images/slide-5.jpg",
    tag: "RECOVERY ASSISTANCE",
    title: "Citizen Support & Recovery Help Desk",
    caption: "One-on-one assistance helping affected residents register claims, locate resources, and recover."
  },
  {
    src: "/images/slide-6.jpg",
    tag: "SEARCH & RESCUE",
    title: "Structural Collapse & Heavy Debris Clearance",
    caption: "Specialized urban search-and-rescue units stabilizing damaged structures and locating survivors."
  },
  {
    src: "/images/slide-7.jpg",
    tag: "INFRASTRUCTURE RECOVERY",
    title: "Emergency Utility & Power Grid Restoration",
    caption: "Municipal crane and line crews clearing downed cables and restoring critical neighborhood corridors."
  },
  {
    src: "/images/slide-8.jpg",
    tag: "VOLUNTEER MOBILIZATION",
    title: "Community Cleanup & Neighborhood Recovery",
    caption: "Civic volunteers working side-by-side to clear mud, debris, and restore homes after severe floods."
  }
];

export default function SlideshowPanel({ slides = DEFAULT_SLIDES, intervalMs = 4500, compact = false }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [paused, slides.length, intervalMs]);

  function goPrev() {
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function goNext() {
    setIndex((prev) => (prev + 1) % slides.length);
  }

  const current = slides[index] || slides[0];

  return (
    <div
      className={`slideshow-panel ${compact ? "slideshow-compact" : ""}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="slideshow-stage">
        {slides.map((slide, idx) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.title}
            className={`slideshow-img ${idx === index ? "is-active" : ""}`}
          />
        ))}

        <div className="slideshow-top-bar">
          <span className="slideshow-tag">{current.tag}</span>
          <span className="slideshow-counter">
            {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
        </div>

        <button
          type="button"
          className="slideshow-arrow slideshow-arrow-left"
          aria-label="Previous slide"
          onClick={goPrev}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          className="slideshow-arrow slideshow-arrow-right"
          aria-label="Next slide"
          onClick={goNext}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="slideshow-footer">
        <div className="slideshow-caption">
          <h3>{current.title}</h3>
          <p>{current.caption}</p>
        </div>

        <div className="slideshow-dots" role="tablist" aria-label="Slideshow navigation">
          {slides.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              className={`slideshow-dot ${idx === index ? "is-active" : ""}`}
              aria-label={`Show slide ${idx + 1}: ${slide.title}`}
              onClick={() => setIndex(idx)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
