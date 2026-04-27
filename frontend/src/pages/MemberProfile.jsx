// Placeholder — full implementation coming in step 7 (member profile page)
import { useParams } from 'react-router-dom'

export default function MemberProfile() {
  const { id } = useParams()
  return (
    <div>
      <h2>Member Profile</h2>
      <p>Profile for member <strong>{id}</strong> coming soon.</p>
    </div>
  )
}
