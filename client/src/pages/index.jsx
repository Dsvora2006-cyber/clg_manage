import { useNavigate } from "react-router-dom";

function Index() {
  const navigate = useNavigate();
  const courses = [
    { name: "BCA", desc: "Bachelor of Computer Applications", duration: "3 Years" },
    { name: "BBA", desc: "Bachelor of Business Administration", duration: "3 Years" },
    { name: "B.Com", desc: "Bachelor of Commerce", duration: "3 Years" },
    { name: "MCA", desc: "Master of Computer Applications", duration: "2 Years" },
  ];

  return (
    <div>
      {/* Navbar */}
      <nav className="navbar">
        <h2 className="logo">
          <img src="/lj-logo.jpg" alt="LJ College logo" className="logo-img" />
          <span>LJ College</span>
        </h2>
        <ul className="nav-links">
          <li><a href="#home">Home</a></li>
          <li><a href="#about">About</a></li>
          <li><a href="#courses">Courses</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>
        <button
          className="btn-login"
          onClick={() => navigate("/login")}
          type="button"
        >
          Sign in
        </button>
      </nav>

      {/* Hero */}
      <section id="home" className="hero">
        <h1>Welcome to LJ College</h1>
        <p>Quality education for a brighter future</p>
        <a href="#courses" className="btn-primary">Explore Courses</a>
      </section>

      {/* About */}
      <section id="about" className="section">
        <h2 className="section-title">About Us</h2>
        <p className="about-text">
          LJ College has been providing quality education for more than 20 years.
          Our experienced faculty and modern facilities help students build a strong
          career.
        </p>
      </section>

      {/* Courses */}
      <section id="courses" className="section grey">
        <h2 className="section-title">Our Courses</h2>
        <div className="course-grid">
          {courses.map((c) => (
            <div className="course-card" key={c.name}>
              <h3>{c.name}</h3>
              <p>{c.desc}</p>
              <span>{c.duration}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="footer">
        <p>LJ College, Ahmedabad, Gujarat</p>
        <p>Email: info@ljcollege.edu.in | Phone: 9876543210</p>
        <p>© 2026 LJ College. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default Index;
