import { useEffect, useState } from "react";
import { useParams, Link } from "react-router";
import { useApp, type Song } from "../../contexts/AppContext";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import { SongEditor } from "../songs/SongEditor";

function SongEditorRoute({ songId }: { songId?: string }) {
  const { songs, songsLoading, songsError } = useApp();
  const { activeOrganizationId, isLoading } = useOrganization();
  const song = songs.find((item) => item.id === songId);
  // Keep the loaded editor mounted during refreshes or organization changes.
  // The editor prevents cross-organization saves while retaining the local draft.
  const [loaded, setLoaded] = useState<{ song?: Song } | null>(() =>
    activeOrganizationId && (!songId || song) ? { song } : null,
  );
  useEffect(() => {
    if (!loaded && activeOrganizationId && (!songId || song))
      setLoaded({ song });
  }, [loaded, activeOrganizationId, songId, song]);
  if (loaded) return <SongEditor song={loaded.song} />;
  if (isLoading || songsLoading)
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Loading song…
      </p>
    );
  if (!activeOrganizationId)
    return (
      <p className="p-6 text-sm text-muted-foreground">
        Select an organization to edit songs.
      </p>
    );
  return (
    <div className="space-y-3 p-6">
      <p role="alert" className="text-sm">
        {songsError || "This song could not be found."}
      </p>
      <Link to="/songs" className="text-sm text-primary underline">
        Back to Song Library
      </Link>
    </div>
  );
}

export function SongEditorPage() {
  const { songId } = useParams();
  return <SongEditorRoute key={songId ?? "new"} songId={songId} />;
}
