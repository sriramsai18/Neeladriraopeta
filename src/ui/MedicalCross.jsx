/** A green cross, the usual clinic mark. (The red cross is a protected emblem.) */
export default function MedicalCross() {
  return (
    <svg className="cross" viewBox="0 0 24 24" role="img" aria-label="Doctor">
      <rect width="24" height="24" rx="4" fill="#0b7a4b" />
      <path d="M9.5 4.5h5v5h5v5h-5v5h-5v-5h-5v-5h5z" fill="#fff" />
    </svg>
  )
}
