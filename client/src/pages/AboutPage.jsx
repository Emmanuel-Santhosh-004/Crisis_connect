import { Link } from "react-router-dom";
import { ShieldCheck, Users, AlertTriangle, PackageSearch } from "lucide-react";
import SlideshowPanel from "../components/SlideshowPanel";

export default function AboutPage() {
  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">ABOUT CRISIS CONNECT</p>
          <h1>Civic Emergency Coordination &amp; Community Resilience</h1>
          <p>
            Built to give citizens, student volunteer organizations, and administrators one reliable communication
            channel during emergencies.
          </p>
        </div>
      </div>

      <div style={{ marginBottom: 28 }}>
        <SlideshowPanel intervalMs={4500} compact />
      </div>

      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="card">
          <AlertTriangle size={22} color="#bd3434" style={{ marginBottom: 10 }} />
          <h3>Verified Emergency Reporting</h3>
          <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
            Citizens can report floods, fires, medical crises, road accidents, infrastructure damage, or missing
            persons. Administrators review and verify reports before dispatching teams so accurate information reaches
            everyone.
          </p>
        </div>
        <div className="card">
          <Users size={22} color="#287c75" style={{ marginBottom: 10 }} />
          <h3>Student &amp; Community Volunteer Wings</h3>
          <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
            Crisis Connect integrates structured youth and civic organizations including National Cadet Corps (NCC),
            National Service Scheme (NSS), Scouts and Guides, Junior Red Cross (JRC), and General Social Volunteers.
          </p>
        </div>
        <div className="card">
          <PackageSearch size={22} color="#142b45" style={{ marginBottom: 10 }} />
          <h3>Privacy-Safe Lost &amp; Found</h3>
          <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
            Displaced items and critical documents are posted without exposing private contact info publicly. Claimants
            provide ownership proof for review by the original poster.
          </p>
        </div>
        <div className="card">
          <ShieldCheck size={22} color="#287c75" style={{ marginBottom: 10 }} />
          <h3>Accountable Administration</h3>
          <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
            Protected administrator controls enforce role-based permissions, volunteer verification, incident status
            tracking, and an auditable administrative activity log.
          </p>
        </div>
      </div>

      <div
        className="card"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16
        }}
      >
        <div>
          <h3 style={{ marginBottom: 4 }}>Ready to participate?</h3>
          <p style={{ margin: 0, fontSize: "14px", color: "var(--text-muted)" }}>
            Register as a community member or apply through our volunteer portal.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link className="btn btn-red" to="/report-emergency">
            Report an Emergency
          </Link>
          <Link className="btn btn-teal" to="/volunteers">
            Become a Volunteer
          </Link>
        </div>
      </div>
    </div>
  );
}
