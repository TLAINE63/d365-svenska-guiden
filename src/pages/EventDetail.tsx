import { useState, useEffect } from "react";
import { optimizedLogo } from "@/lib/optimizedLogo";
import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import SEOHead from "@/components/SEOHead";
import { buildMetaTitle } from "@/lib/metaTitle";
import { buildMetaDescription } from "@/lib/metaDescription";
import { buildStockholmIso } from "@/lib/eventDateIso";

const TIME_OK = (t: string | null | undefined): t is string =>
  !!t && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(t);
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Calendar, 
  Clock, 
  Video, 
  MapPin, 
  ExternalLink, 
  Play,
  Users,
  Building2,
  ArrowLeft,
  Loader2,
  Share2
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useToast } from "@/hooks/use-toast";
import { formatDateYYYYMMDD } from "@/lib/utils";

export interface Partner {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  logo_dark_bg: boolean;
  description?: string | null;
}

export interface PartnerEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  end_time: string | null;
  is_online: boolean;
  location: string | null;
  event_link: string | null;
  registration_link: string | null;
  registration_deadline: string | null;
  image_url: string | null;
  recording_url: string | null;
  recording_available: boolean;
  partners: Partner | null; // Can be null for d365.se events
}

interface EventDetailProps {
  initialData?: PartnerEvent | null;
}

const EventDetail = ({ initialData = null }: EventDetailProps) => {
  const { eventId } = useParams<{ eventId: string }>();
  const [event, setEvent] = useState<PartnerEvent | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [notFound, setNotFound] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchEvent = async () => {
      if (!eventId) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-events?action=get-event&eventId=${eventId}`,
          {
            headers: {
              "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
          }
        );

        if (!res.ok) {
          if (res.status === 404) {
            setNotFound(true);
          }
          setLoading(false);
          return;
        }

        const data = await res.json();
        setEvent(data.event);
      } catch (err) {
        console.error("Error fetching event:", err);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [eventId]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return formatDateYYYYMMDD(date);
  };

  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return null;
    return timeStr.slice(0, 5);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: event?.title,
          text: event?.description || undefined,
          url,
        });
      } catch {
        // User cancelled or error
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast({
        title: "Länk kopierad",
        description: "Eventlänken har kopierats till urklipp.",
      });
    }
  };

  const isPastEvent = event ? new Date(event.event_date) < new Date() : false;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <SEOHead
          title="Dynamics 365-event – webinar och seminarium"
          description="Detaljer om ett Dynamics 365-event: innehåll, datum, format och anmälan. Kostnadsfria webinars och seminarier från Microsoft-partners i Sverige."
          canonicalPath={`/events/${eventId ?? ""}`}
          breadcrumbs={[
            { name: "Hem", url: "/" },
            { name: "Events", url: "/events/" },
          ]}
        />
        <Navbar />
        <main>
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 page-top pb-10">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
            Dynamics 365-event
          </h1>
          <p className="text-muted-foreground mb-8 max-w-2xl">
            Hämtar information om eventet. Se alla kommande webinars och seminarier på{" "}
            <Link to="/events/" className="underline">eventsidan</Link>.
          </p>
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (notFound || !event) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main>
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 page-top pb-10">
          <Card className="max-w-lg mx-auto">
            <CardContent className="py-12 text-center">
              <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h1 className="text-2xl font-bold mb-2">Event hittades inte</h1>
              <p className="text-muted-foreground mb-6">
                Eventet du söker finns inte eller har tagits bort.
              </p>
              <Button asChild>
                <Link to="/events/">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Tillbaka till events
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
        </main>
        <Footer />
      </div>
    );
  }

  const seoTitle = buildMetaTitle({
    baseTitle: event.partners?.name
      ? `${event.title} – ${event.partners.name}`
      : event.title,
    primaryKeyword: "Dynamics 365",
  }).value;
  const seoDescription = buildMetaDescription([
    event.description,
    `${event.title} – ett ${event.is_online ? "online-event" : "event"} från ${event.partners?.name || "d365.se"} om Microsoft Dynamics 365.`,
  ]);
  // Build ISO startDate/endDate in Europe/Stockholm with correct offset
  const startResult = buildStockholmIso(event.event_date, event.event_time);
  const endResult = event.end_time
    ? buildStockholmIso(event.event_date, event.end_time)
    : null;

  // Validate end > start (when both have times)
  const dateIssues: string[] = [...startResult.issues, ...(endResult?.issues || [])];
  if (event.event_time && event.end_time && TIME_OK(event.event_time) && TIME_OK(event.end_time)) {
    if (event.end_time <= event.event_time) {
      dateIssues.push(`end_time (${event.end_time}) must be after event_time (${event.event_time})`);
    }
  }

  if (dateIssues.length > 0 && import.meta.env.DEV) {
    console.warn(
      `[EventDetail] Event ${event.id} (${event.title}) date issues:`,
      dateIssues
    );
  }

  const startDate = startResult.value;
  const endDate = endResult?.value;
  const eventUrl = `https://d365.se/events/${event.id}/`;
  const partnerUrl = event.partners?.slug
    ? `https://d365.se/partner/${event.partners.slug}/`
    : "https://d365.se/";
  const organizerName = event.partners?.name || "d365.se";
  const registrationUrl = event.registration_link || event.event_link || eventUrl;

  const eventSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: seoDescription,
    startDate,
    ...(endDate ? { endDate } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: event.is_online
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode",
    inLanguage: "sv-SE",
    isAccessibleForFree: true,
    url: eventUrl,
    ...(event.image_url ? { image: [event.image_url] } : {}),
    organizer: {
      "@type": "Organization",
      name: organizerName,
      url: partnerUrl,
    },
    performer: {
      "@type": "Organization",
      name: organizerName,
    },
    location: event.is_online
      ? {
          "@type": "VirtualLocation",
          url: event.event_link || eventUrl,
        }
      : {
          "@type": "Place",
          name: event.location || organizerName,
          address: {
            "@type": "PostalAddress",
            addressLocality: event.location || "Sverige",
            addressCountry: "SE",
          },
        },
    offers: {
      "@type": "Offer",
      url: registrationUrl,
      price: "0",
      priceCurrency: "SEK",
      availability: "https://schema.org/InStock",
      validFrom: new Date().toISOString().split("T")[0],
      ...(event.registration_deadline
        ? { validThrough: event.registration_deadline }
        : {}),
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath={`/events/${event.id}`}
        ogImage={event.image_url || "https://d365.se/og-events.png"}
        ogImageAlt={event.title}
        ogType="website"
        articlePublishedTime={startDate}
        articleModifiedTime={event.event_date}
        articleAuthor={organizerName}
        articleSection="Events"
      />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(eventSchema)}</script>
      </Helmet>

      <Navbar />
      <main>

      {/* Hero Section */}
      <section className="relative overflow-hidden page-top pb-12 bg-gradient-to-br from-violet-600 via-purple-600 to-violet-700">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-white/10 rounded " />
        
        <div className="relative container mx-auto max-w-6xl px-4 sm:px-6">
          <Link 
            to="/events/" 
            className="inline-flex items-center gap-2 text-white/80 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Alla events
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Badge className="bg-white/20 text-white border-white/30">
              {event.is_online ? (
                <><Video className="w-3 h-3 mr-1" /> Online</>
              ) : (
                <><MapPin className="w-3 h-3 mr-1" /> På plats</>
              )}
            </Badge>
            {isPastEvent && (
              <Badge variant="secondary" className="bg-white/10 text-white border-white/20">
                Avslutat
              </Badge>
            )}
            {event.recording_available && event.recording_url && (
              <Badge className="bg-red-500/80 text-white border-red-400/50">
                <Play className="w-3 h-3 mr-1" /> Inspelning tillgänglig
              </Badge>
            )}
          </div>

          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 max-w-4xl">
            {event.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-white/90">
            <span className="flex items-center gap-2 font-medium">
              <Calendar className="w-5 h-5" />
              {formatDate(event.event_date)}
            </span>
            {event.event_time && (
              <span className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                {formatTime(event.event_time)}
                {event.end_time && ` - ${formatTime(event.end_time)}`}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="py-12">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {event.image_url && (
                <img 
                  src={event.image_url} 
                  alt={event.title}
                  className="w-full rounded  object-cover max-h-96"
                />
              )}

              {event.description && (
                <div className="prose prose-lg max-w-none">
                  <h2 className="text-xl font-semibold mb-4">Om eventet</h2>
                  <p className="text-muted-foreground whitespace-pre-wrap">{event.description}</p>
                </div>
              )}

              {!event.is_online && event.location && (
                <div>
                  <h2 className="text-xl font-semibold mb-4">Plats</h2>
                  <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                    <MapPin className="w-5 h-5 text-violet-600 mt-0.5" />
                    <span>{event.location}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Registration Card */}
              <Card className="sticky top-24">
                <CardContent className="p-6 space-y-6">
                  {/* Partner/d365.se Info */}
                  <div className="flex items-center gap-4">
                    {event.partners ? (
                      <Link to={`/partner/${event.partners.slug}`}>
                        <div className={`w-16 h-16 rounded flex items-center justify-center border ${
                          event.partners.logo_dark_bg ? 'bg-slate-700' : 'bg-white'
                        }`}>
                          {event.partners.logo_url ? (
                            <img 
                              src={optimizedLogo(event.partners.logo_url)} 
                              alt={event.partners.name}
                              className="max-w-12 max-h-12 object-contain"
                            />
                          ) : (
                            <Building2 className="w-6 h-6 text-muted-foreground" />
                          )}
                        </div>
                      </Link>
                    ) : (
                      <div className="w-16 h-16 rounded flex items-center justify-center border bg-primary/10">
                        <span className="text-lg font-bold text-primary">d365</span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-muted-foreground">Arrangör</p>
                      {event.partners ? (
                        <Link 
                          to={`/partner/${event.partners.slug}`}
                          className="font-semibold hover:text-violet-600 transition-colors"
                        >
                          {event.partners.name}
                        </Link>
                      ) : (
                        <span className="font-semibold">d365.se</span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-3">
                    {event.recording_available && event.recording_url ? (
                      <Button asChild className="w-full gap-2 bg-red-600 hover:bg-red-700">
                        <a href={event.recording_url} target="_blank" rel="noopener noreferrer">
                          <Play className="w-4 h-4" />
                          Se inspelning
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </Button>
                    ) : !isPastEvent && event.registration_link ? (
                      <Button asChild className="w-full gap-2 bg-violet-600 hover:bg-violet-700">
                        <a href={event.registration_link} target="_blank" rel="noopener noreferrer">
                          <Users className="w-4 h-4" />
                          Anmäl dig
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </Button>
                    ) : null}

                    {!isPastEvent && event.is_online && event.event_link && (
                      <Button asChild variant="outline" className="w-full gap-2">
                        <a href={event.event_link} target="_blank" rel="noopener noreferrer">
                          <Video className="w-4 h-4" />
                          Möteslänk
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </Button>
                    )}

                    <Button variant="outline" className="w-full gap-2" onClick={handleShare}>
                      <Share2 className="w-4 h-4" />
                      Dela event
                    </Button>
                  </div>

                  {/* Deadline Info */}
                  {!isPastEvent && event.registration_deadline && (
                    <p className="text-sm text-muted-foreground text-center">
                      Sista anmälningsdag: {formatDate(event.registration_deadline)}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      </main>
      <Footer />
    </div>
  );
};

export default EventDetail;
