function Card({ title, children, className = "" }) {
  return (
    <section className={`glass-card ${className}`}>
      {title ? <h3 className="card-title">{title}</h3> : null}
      {children}
    </section>
  );
}

export default Card;
