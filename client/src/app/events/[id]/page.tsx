"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type EventItem = {
  _id: string;
  title: string;
  description: string;
  imageUrl?: string;
  location: string;
  category: string;
  eventDate: string;
  organizerName: string;
  joinedCount?: number;
};

function EventDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadEvent() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${api}/api/events/${params.id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Event not found.");
        }

        if (!cancelled) {
          setEvent(data.event);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Event not found."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (params.id) {
      loadEvent();
    }

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  async function join() {
    if (!session) {
      router.push("/login");
      return;
    }

    if (joining) return;

    try {
      setJoining(true);
      setMessage("");

      const response = await fetch(
        `${api}/api/events/${params.id}/join`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not join this event.");
        return;
      }

      setMessage(data.message || "Successfully joined the event.");

      if (data.event) {
        setEvent(data.event);
      } else {
        setEvent(current =>
          current
            ? {
                ...current,
                joinedCount: (current.joinedCount || 0) + 1,
              }
            : current
        );
      }
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setJoining(false);
    }
  }

  if (loading) {
    return (
      <main className="form-page">
        <p>Loading event...</p>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="form-page">
        <Link href="/events" className="form-back">
          Back to events
        </Link>
        <p>{error || "Event not found."}</p>
      </main>
    );
  }

  const eventDate = new Date(event.eventDate);
  const formattedDate = Number.isNaN(eventDate.getTime())
    ? event.eventDate
    : eventDate.toLocaleString();

  return (
    <main className="form-page">
      <Link href="/events" className="form-back">
        ← Back to events
      </Link>

      <article className="detail-panel">
        <div
          className="detail-image"
          style={{
            backgroundImage: `url("${event.imageUrl || "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=85"}")`,
          }}
        />

        <div className="detail-copy">
          <span className="section-kicker">{event.category}</span>

          <h1>{event.title}</h1>

          <p className="detail-meta">
            {formattedDate} · {event.location}
          </p>

          <p>{event.description}</p>

          <p>
            Organized by {event.organizerName} ·{" "}
            {event.joinedCount || 0} joined
          </p>

          <button
            className="button"
            onClick={join}
            disabled={joining}
          >
            {joining ? "Joining..." : "Join this event"}
          </button>

          {message && (
            <p role="status" aria-live="polite">
              {message}
            </p>
          )}
        </div>
      </article>
    </main>
  );
}

export default function EventDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="form-page">
          Loading event...
        </main>
      }
    >
      <EventDetailsContent />
    </Suspense>
  );
}