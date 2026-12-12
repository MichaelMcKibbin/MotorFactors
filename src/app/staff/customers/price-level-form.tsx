"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PriceLevel } from "@/lib/pricing";
import { useCustomerMessage } from "./customer-messages";

type Option = { level: PriceLevel; discount: number };
type Customer = { id: string; businessName: string; priceLevel: PriceLevel; version: number };

export default function PriceLevelForm({ customer, options }: { customer: Customer; options: Option[] }) {
  const router = useRouter();
  const setGlobalMessage = useCustomerMessage();
  const [editing, setEditing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [snapshot, setSnapshot] = useState(customer);
  const [proposed, setProposed] = useState<PriceLevel>(customer.priceLevel);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const discount = (level: PriceLevel) => options.find((option) => option.level === level)?.discount;

  function cancel() {
    setEditing(false);
    setReviewing(false);
    setProposed(customer.priceLevel);
  }

  async function confirm() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/staff/customers/price-level", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ customerId: snapshot.id, expectedVersion: snapshot.version, newLevel: proposed }),
      });
      const result: { status?: string; error?: string; businessName?: string; previousLevel?: PriceLevel; newLevel?: PriceLevel } = await response.json();
      if (!response.ok) {
        if (response.status === 409 || response.status === 404) {
          setGlobalMessage(result.error ?? "Please review the current account information.");
          cancel();
          router.refresh();
        } else {
          setMessage(result.error ?? "The price level could not be updated. Please try again.");
        }
      } else if (result.status === "updated" && result.businessName && result.previousLevel && result.newLevel) {
        setGlobalMessage(`${result.businessName}'s price level has been changed from ${result.previousLevel} to ${result.newLevel}. The new discount is ${discount(result.newLevel)}%.`);
        cancel();
        router.refresh();
      } else if (result.status === "unchanged") {
        setMessage("No change is required.");
        cancel();
        router.refresh();
      } else {
        setMessage("The server returned an unexpected response. Refresh to check the current price level.");
        router.refresh();
      }
    } catch {
      setMessage("The request could not be completed. Refresh to check the current price level before trying again.");
      router.refresh();
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div>
      {message && <p className="notice" role="status">{message}</p>}
      {!editing ? (
        <button type="button" className="button button-primary" onClick={() => { setMessage(""); setGlobalMessage(""); setSnapshot(customer); setProposed(customer.priceLevel); setEditing(true); }}>
          Change Price Level <span className="sr-only">for {customer.businessName}</span>
        </button>
      ) : (
        <div className="customer-edit">
          <p><strong>{snapshot.businessName}</strong>: {snapshot.priceLevel} ({discount(snapshot.priceLevel)}% discount)</p>
          {!reviewing ? (
            <>
              <label htmlFor={`level-${customer.id}`}>Proposed price level</label>
              <select id={`level-${customer.id}`} value={proposed} onChange={(event) => {
                const selected = options.find((option) => option.level === event.target.value);
                if (selected) setProposed(selected.level);
              }}>
                {options.map((option) => <option key={option.level} value={option.level}>{option.level} ({option.discount}% discount)</option>)}
              </select>
              <div className="search-actions">
                <button type="button" className="button button-primary" onClick={() => setReviewing(true)}>Review Change</button>
                <button type="button" onClick={cancel}>Cancel</button>
              </div>
            </>
          ) : (
            <>
              <p>Change {snapshot.businessName} from {snapshot.priceLevel} ({discount(snapshot.priceLevel)}% discount) to {proposed} ({discount(proposed)}% discount)?</p>
              <p>This change will affect the customer&apos;s trade prices on their next product search or page refresh.</p>
              <div className="search-actions">
                <button type="button" className="button button-primary" disabled={pending} onClick={confirm}>{pending ? "Saving..." : "Confirm Change"}</button>
                <button type="button" disabled={pending} onClick={cancel}>Cancel</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
