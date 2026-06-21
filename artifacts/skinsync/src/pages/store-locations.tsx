import { useListStoreLocations, getListStoreLocationsQueryKey } from "@workspace/api-client-react";
import { MapPin, Phone, Clock } from "lucide-react";

export default function StoreLocations() {
  const { data: locations, isLoading } = useListStoreLocations({
    query: { queryKey: getListStoreLocationsQueryKey() },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-muted rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-serif mb-2">Lola Store Locations</h1>
        <p className="text-muted-foreground">Find us near you</p>
      </header>

      {(!locations || locations.length === 0) ? (
        <div className="text-center py-16">
          <MapPin className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-muted-foreground">No store locations available yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {locations.map((loc) => (
            <div
              key={loc.id}
              data-testid={`card-location-${loc.id}`}
              className="bg-card border border-border rounded-2xl p-5"
            >
              <h2 className="font-semibold text-lg mb-3">{loc.name}</h2>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-primary mt-0.5 flex-none" />
                  <span>{loc.address}, {loc.city}, {loc.state}</span>
                </div>
                {loc.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-primary flex-none" />
                    <a href={`tel:${loc.phone}`} className="hover:text-primary">{loc.phone}</a>
                  </div>
                )}
                {loc.openingHours && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary flex-none" />
                    <span>{loc.openingHours}</span>
                  </div>
                )}
              </div>
              {loc.latitude && loc.longitude && (
                <a
                  href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`link-map-${loc.id}`}
                  className="mt-4 block w-full py-2 text-center text-sm font-medium border border-primary/30 text-primary rounded-xl hover:bg-primary/5 transition-colors"
                >
                  Get Directions
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
