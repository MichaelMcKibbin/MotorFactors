"use client";

import { useState } from "react";
import type { Preview } from "@/lib/import/types";

type Summary = Preview["summary"];
type Response = { error?: string; errors?: string[]; preview?: Preview; token?: string | null; result?: Summary };
const PAGE_SIZE = 50;

function price(cents: number) {
  return `€${(cents / 100).toFixed(2)}`;
}

export default function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [result, setResult] = useState<Summary | null>(null);
  const [resultWarnings, setResultWarnings] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);
  const [inputKey, setInputKey] = useState(0);

  function reset() {
    setFile(null);
    setPreview(null);
    setToken(null);
    setResult(null);
    setResultWarnings([]);
    setErrors([]);
    setPage(0);
    setInputKey((key) => key + 1);
  }

  async function submit(action: "preview" | "confirm") {
    if (!file || busy) return;
    setBusy(true);
    setErrors([]);
    const form = new FormData();
    form.append("file", file);
    form.append("action", action);
    if (action === "confirm" && token) form.append("token", token);
    try {
      const response = await fetch("/api/staff/import", { method: "POST", body: form });
      const data: Response = await response.json();
      if (!response.ok || data.error || data.errors?.length) {
        setErrors(data.errors ?? [data.error ?? "The request could not be completed."]);
        if (action === "confirm") setToken(null);
      } else if (data.preview) {
        setPreview(data.preview);
        setToken(data.token ?? null);
        setPage(0);
      } else if (data.result) {
        setResult(data.result);
        setResultWarnings([
          ...(preview?.warnings ?? []),
          ...(preview?.records.flatMap((record) =>
            record.warnings.map((warning) => `Record ${record.recordNumber}: ${warning}`),
          ) ?? []),
        ]);
        setPreview(null);
        setToken(null);
      } else {
        setErrors(["The server returned an unexpected response."]);
      }
    } catch {
      setErrors(["The request failed. Check your connection and preview the file again before retrying."]);
      if (action === "confirm") setToken(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="import-flow">
      <div className="notice">
        <strong>File requirements</strong>
        <p>CSV in UTF-8, up to 5 MiB and 10,000 records. Required columns: <code>part_number</code>, <code>description</code>, <code>list_price</code>, <code>stock</code>. Prices are in euros excluding VAT. Existing products absent from the file are not deleted.</p>
      </div>
      {!result && !preview && (
        <div className="form-card">
          <label htmlFor="csv-file">CSV file</label>
          <input
            accept=".csv,text/csv"
            disabled={busy}
            id="csv-file"
            key={inputKey}
            type="file"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setErrors([]);
            }}
          />
          {file && <p>Selected: {file.name} ({file.size.toLocaleString()} bytes)</p>}
          <button className="button button-primary" disabled={!file || busy} onClick={() => void submit("preview")} type="button">
            {busy ? "Validating..." : "Validate and Preview"}
          </button>
        </div>
      )}
      {errors.length > 0 && (
        <div className="notice" role="alert">
          {errors.map((error, index) => <p key={index}>{error}</p>)}
          {preview && <button className="button button-primary" disabled={busy} onClick={reset} type="button">Start again</button>}
        </div>
      )}
      {preview && (
        <section aria-labelledby="preview-heading">
          <h2 id="preview-heading">Preview: {preview.filename}</h2>
          <p>Record numbers count data records, not physical lines. Rejected records will not be imported.</p>
          <div className="import-summary">
            <span>Total: {preview.summary.total}</span>
            <span>New: {preview.summary.new}</span>
            <span>Updated: {preview.summary.updated}</span>
            <span>Unchanged: {preview.summary.unchanged}</span>
            <span>Rejected: {preview.summary.rejected}</span>
            <span>Records with warnings: {preview.summary.warned}</span>
          </div>
          {preview.warnings.map((warning) => <p className="notice" key={warning}>{warning}</p>)}
          <div className="import-table-wrap">
            <table className="import-table">
              <thead><tr><th>Record</th><th>Part number</th><th>Description</th><th>Price (ex. VAT)</th><th>Stock</th><th>Status and messages</th></tr></thead>
              <tbody>
                {preview.records.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((record) => (
                  <tr key={record.recordNumber}>
                    <td>{record.recordNumber}</td>
                    <td>{record.partNumber || "—"}</td>
                    <td>{record.product?.description ?? "—"}{record.status === "UPDATED" && record.previous && record.product?.description !== record.previous.description && <p>Was: {record.previous.description}</p>}</td>
                    <td>{record.product ? price(record.product.listPriceCents) : "—"}{record.status === "UPDATED" && record.previous && record.product?.listPriceCents !== record.previous.listPriceCents && <p>Was: {price(record.previous.listPriceCents)}</p>}</td>
                    <td>{record.product?.stockQuantity ?? "—"}{record.status === "UPDATED" && record.previous && record.product?.stockQuantity !== record.previous.stockQuantity && <p>Was: {record.previous.stockQuantity}</p>}</td>
                    <td><strong>{record.status}</strong>{record.errors.map((error, index) => <p key={`e${index}`}>{error}</p>)}{record.warnings.map((warning, index) => <p key={`w${index}`}>Warning: {warning}</p>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="import-actions">
            <button type="button" disabled={page === 0 || busy} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page + 1} of {Math.ceil(preview.records.length / PAGE_SIZE)}</span>
            <button type="button" disabled={(page + 1) * PAGE_SIZE >= preview.records.length || busy} onClick={() => setPage(page + 1)}>Next</button>
          </div>
          <p>Confirm to add {preview.summary.new} and update {preview.summary.updated} products. {preview.summary.rejected} rejected records will be excluded; no existing products will be deleted.</p>
          <div className="import-actions">
            <button className="button button-primary" disabled={!token || busy} onClick={() => void submit("confirm")} type="button">{busy ? "Importing..." : "Confirm Import"}</button>
            <button className="button" disabled={busy} onClick={reset} type="button">Cancel</button>
          </div>
        </section>
      )}
      {result && (
        <section aria-live="polite">
          <h2>Import completed successfully</h2>
          <p>{result.new} products added, {result.updated} updated, {result.unchanged} unchanged and {result.rejected} records rejected. {result.warned} records had warnings.</p>
          {resultWarnings.length > 0 && (
            <div className="notice">
              <strong>Warnings</strong>
              {resultWarnings.slice(0, PAGE_SIZE).map((warning, index) => <p key={index}>{warning}</p>)}
              {resultWarnings.length > PAGE_SIZE && <p>{resultWarnings.length - PAGE_SIZE} more warnings were shown in the preview.</p>}
            </div>
          )}
          <button className="button button-primary" onClick={reset} type="button">Import another file</button>
        </section>
      )}
    </div>
  );
}
