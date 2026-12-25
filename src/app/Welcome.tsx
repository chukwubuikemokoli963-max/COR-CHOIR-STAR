import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { entryRoutes } from './registry'
import logo from '../assets/cor-logo.jpg'
import './welcome.css'

export function Welcome() {
  return <section className="welcome" aria-labelledby="choir-name">
    <div className="logo-frame">
      <img className="choir-logo" src={logo} alt="Chapel of Redemption Choir logo" width="720" height="727" />
    </div>
    <h1 id="choir-name">COR <span>CHOIR</span></h1>
    <p className="choir-name">Chapel of Redemption Choir</p>
    <p className="campus">UNIZIK Permanent Site</p>
    <div className="flourish" aria-hidden>✦</div>
    <p className="motto">Many voices. One song of praise.</p>
    <Link className="primary-action" to={entryRoutes.register.path}>
      Get Started <ArrowRight size={20} aria-hidden />
    </Link>
    <p className="account">Already have an account? <Link to={entryRoutes.signIn.path}>Sign in</Link></p>
  </section>
}

export function RegistrationPage() {
  return <section className="welcome">
    <h1>Register</h1>
    <p className="choir-name">Registration is coming soon.</p>
    <Link className="primary-action" to={entryRoutes.welcome.path}>
      <ArrowLeft size={20} aria-hidden /> Back to welcome
    </Link>
  </section>
}
