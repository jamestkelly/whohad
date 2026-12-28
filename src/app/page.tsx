export default function Home() {
  return (
    <>
      <header>
        <span className="brand">WhoHad</span>
        <a href="https://github.com/jamestkelly/whohad">
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </header>
      <main>
        <div className="intro">
          <h1>Who had<br />the squid?</h1>
          <p>
            Split dinner by dish or divide it evenly. Everyone sees their share,
            right down to the Sunday surcharge.
          </p>
          <a href="https://github.com/users/jamestkelly/projects/5">
            View roadmap <span aria-hidden="true">→</span>
          </a>
        </div>
        <section aria-label="Example bill split">
          <div className="receipt">
            <h2>Dinner for four</h2>
            <p>Sample split · AUD</p>
            <dl>
              <dt>Alex</dt><dd>$44.00</dd>
              <dt>Sam</dt><dd>$36.30</dd>
              <dt>Jo</dt><dd>$28.60</dd>
              <dt>Kit</dt><dd>$35.20</dd>
            </dl>
            <div className="total">Total <span>$144.10</span></div>
            <small>Includes 10% Sunday surcharge</small>
          </div>
        </section>
      </main>
    </>
  );
}
