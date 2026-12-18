import React, { useState } from "react";
import {
  Gole,
  GoleCurrency,
  GoleDate,
  GoleInput,
  GolePairs,
  GoleProvider,
  GoleText,
  GoleTime,
  useGole,
  useGoleFontReady
} from "@gole-number-system/react-gole";

const ORDERS = [
  {
    id: "ORD-005055-002347",
    item: "Industrial Sensor Kit",
    qty: 3,
    price: 12747.2,
    date: "2026-11-20",
    time: "2026-11-20T09:05:00"
  },
  {
    id: "ORD-000099-000100",
    item: "Microcontroller Pack",
    qty: 12,
    price: 499.0,
    date: "2026-12-01",
    time: "2026-12-01T14:30:00"
  },
  {
    id: "ORD-123456-789012",
    item: "Thermal Label Printer",
    qty: 1,
    price: 18450.5,
    date: "2026-12-18",
    time: "2026-12-18T18:45:00"
  }
];

function HookSummary({ buildMode }) {
  const fontReady = useGoleFontReady(buildMode);
  const customHook = useGole(1234.5, { decimals: 2, build: buildMode });

  return (
    <section aria-labelledby="hook-heading" className="card">
      <h2 id="hook-heading">Hook &amp; Font Diagnostics</h2>
      <p data-testid="font-status">
        Active Build: <strong>{buildMode}</strong> | Font Loaded:{" "}
        <strong data-testid="font-ready-flag">{String(fontReady)}</strong>
      </p>
      <p data-testid="hook-output">
        <code>useGole(1234.5, &#123; decimals: 2 &#125;)</code> → text:{" "}
        <span className="gole" role="img" aria-label={customHook.label}>
          {customHook.text}
        </span>{" "}
        | label: <span>{customHook.label}</span> | pairs:{" "}
        <span>{customHook.pairs.join("|")}</span> | count:{" "}
        <span>{customHook.count}</span>
      </p>
    </section>
  );
}

export default function App({ buildMode }) {
  const [amount, setAmount] = useState("1234.50");

  return (
    <GoleProvider build={buildMode} locale="en-IN">
      <div className="page">
        <header className="header">
          <div>
            <h1>Gole Storefront — Prices &amp; Order IDs</h1>
            <p className="subtitle">
              Visual regression &amp; accessibility test UI using{" "}
              <code>@gole-number-system/react-gole</code> ({buildMode} build)
            </p>
          </div>
          <nav aria-label="Font build switcher" className="nav-links">
            <a href="?build=ligature" aria-current={buildMode === "ligature" ? "page" : undefined}>
              Ligature Build
            </a>
            <a href="?build=pua" aria-current={buildMode === "pua" ? "page" : undefined}>
              PUA Build
            </a>
          </nav>
        </header>

        <main className="main-grid">
          <section aria-labelledby="orders-heading" className="card">
            <h2 id="orders-heading">Recent Orders</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Order ID</th>
                    <th scope="col">Item</th>
                    <th scope="col">Qty</th>
                    <th scope="col">Price (INR)</th>
                    <th scope="col">Date</th>
                    <th scope="col">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {ORDERS.map((o) => (
                    <tr key={o.id} data-testid={`row-${o.id}`}>
                      <td data-testid={`order-id-${o.id}`}>
                        <GoleText>{o.id}</GoleText>
                      </td>
                      <td>{o.item}</td>
                      <td data-testid={`qty-${o.id}`}>
                        <Gole value={o.qty} minPairs={2} />
                      </td>
                      <td data-testid={`price-${o.id}`}>
                        <GoleCurrency value={o.price} currency="INR" locale="en-IN" />
                      </td>
                      <td>
                        <GoleDate value={o.date} />
                      </td>
                      <td>
                        <GoleTime value={o.time} format="HH:mm" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="interactive-heading" className="card">
            <h2 id="interactive-heading">Interactive Price Input &amp; Pair Inspector</h2>
            <div className="field-group">
              <label htmlFor="order-amount-input">Enter Order Amount (INR)</label>
              <GoleInput
                id="order-amount-input"
                value={amount}
                onValueChange={setAmount}
                allowDecimal={true}
                allowNegative={true}
                aria-label="Enter Order Amount (INR)"
                wrapperClassName="gole-input-wrap"
              />
              <p className="helper">
                Live Decimal Value: <strong data-testid="live-amount-decimal">{amount || "0"}</strong>
              </p>
            </div>

            <div className="pairs-box" data-testid="pairs-inspector">
              <h3>Digit Pair Breakdown (123 and 0007)</h3>
              <div className="pairs-row">
                <GolePairs value={123} showDigits={true} />
                <GolePairs value="0007" minPairs={2} showDigits={true} />
              </div>
            </div>
          </section>

          <HookSummary buildMode={buildMode} />
        </main>

        <footer className="footer">
          <p>Gole Number System™ by eSetu Solutions Pvt. Ltd. – https://esetu.in</p>
        </footer>
      </div>
    </GoleProvider>
  );
}
