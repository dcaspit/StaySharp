export function Banner({ message }: { message: string }) {
  return (
    <div role="alert" className="banner">
      {message}
    </div>
  )
}
