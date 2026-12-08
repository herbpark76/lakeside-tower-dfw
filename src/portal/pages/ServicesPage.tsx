import { Link } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, CalendarCheck, Hammer, Truck, UserCheck } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader } from '../components/PortalUI';
import { RoleNote } from '../components/ServiceUI';
import { useAuth } from '../auth/AuthContext';
import { useMoves, useRenovations, useReservations, useVisitors } from '../data/hooks';
import { nextVisitDay, todayKey, visitorExpectedOn } from '../utils/serviceRules';

interface ServiceCard {
  title: string;
  description: string;
  to?: string;
  icon: LucideIcon;
  count?: number;
  countLabel?: (n: number) => string;
}

function Card({ card }: { card: ServiceCard }) {
  const Icon = card.icon;
  const body = (
    <>
      <Icon size={24} strokeWidth={1.5} className="text-brass-on-light" aria-hidden="true" />
      <h2 className="serif mt-4 text-2xl leading-snug text-lake">{card.title}</h2>
      <p className="mt-2 text-[15px] leading-6 text-lake/70">{card.description}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        {card.to ? (
          <>
            {card.count !== undefined && card.countLabel && (
              <span
                className={`rounded-full px-3 py-1 text-[13px] font-semibold ${
                  card.count > 0 ? 'bg-lake text-cream' : 'bg-lake/5 text-lake/60'
                }`}
              >
                {card.countLabel(card.count)}
              </span>
            )}
            <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-semibold text-brass-on-light">
              Open <ArrowRight size={14} />
            </span>
          </>
        ) : (
          <span className="rounded-full border border-dashed border-lake/25 px-3 py-1 text-[13px] font-semibold text-lake/55">
            Coming soon
          </span>
        )}
      </div>
    </>
  );
  const className = 'flex h-full flex-col border border-lake/10 bg-white p-6 break-words';
  return (
    <li>
      {card.to ? (
        <Link to={card.to} className={`${className} transition hover:border-brass`}>
          {body}
        </Link>
      ) : (
        <div className={`${className} opacity-80`}>{body}</div>
      )}
    </li>
  );
}

export function ServicesPage() {
  const { user } = useAuth();
  const { reservations } = useReservations();
  const { moves } = useMoves();
  const { visitors } = useVisitors();
  const { renovations } = useRenovations();
  const today = todayKey();
  const isStaff = user?.role === 'staff';
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  // Owners and board: their own open requests. Staff: what's waiting on them.
  const ownOpen = {
    reservations: reservations.filter(
      (r) => r.userId === user?.id && (r.status === 'requested' || r.status === 'approved') && r.endDate >= today,
    ).length,
    moves: moves.filter(
      (m) => m.userId === user?.id && (m.status === 'requested' || m.status === 'confirmed') && m.date >= today,
    ).length,
    visitors: visitors.filter((p) => p.userId === user?.id && nextVisitDay(p, today) !== null).length,
    renovations: renovations.filter(
      (r) => r.userId === user?.id && r.status !== 'approved' && r.status !== 'declined',
    ).length,
  };
  const staffWaiting = {
    reservations: reservations.filter((r) => r.status === 'requested' && r.endDate >= today).length,
    moves: moves.filter((m) => m.status === 'requested').length,
    visitors: visitors.filter((p) => visitorExpectedOn(p, today) && !p.checkIns[today]).length,
    // Staff don't decide renovations; they need to know about approved work.
    renovations: renovations.filter((r) => r.status === 'approved' && r.endDate >= today).length,
  };

  const cards: ServiceCard[] = [
    {
      title: 'Amenity Reservations',
      description: 'Book a guest suite, the Wine Room, Club Room, Screening Room or Golf Simulator.',
      to: '/portal/services/reservations',
      icon: CalendarCheck,
      count: isStaff ? staffWaiting.reservations : ownOpen.reservations,
      countLabel: isStaff
        ? (n) => plural(n, 'awaiting approval', 'awaiting approval')
        : (n) => (n === 0 ? 'None open' : plural(n, 'open reservation', 'open reservations')),
    },
    {
      title: 'Moves & Deliveries',
      description: 'Reserve the service elevator for a move, large delivery or contractor load-in.',
      to: '/portal/services/moves',
      icon: Truck,
      count: isStaff ? staffWaiting.moves : ownOpen.moves,
      countLabel: isStaff
        ? (n) => plural(n, 'awaiting confirmation', 'awaiting confirmation')
        : (n) => (n === 0 ? 'None open' : plural(n, 'open request', 'open requests')),
    },
    {
      title: 'Visitors & Vendors',
      description: 'Let the front desk know about guests, contractors, cleaners and deliveries.',
      to: '/portal/services/visitors',
      icon: UserCheck,
      count: isStaff ? staffWaiting.visitors : ownOpen.visitors,
      countLabel: isStaff
        ? (n) => plural(n, 'still expected today', 'still expected today')
        : (n) => (n === 0 ? 'None expected' : plural(n, 'expected visitor', 'expected visitors')),
    },
    {
      title: 'Renovation Requests',
      description: 'Ask the board to review planned work in your residence before it starts.',
      to: '/portal/services/renovations',
      icon: Hammer,
      count: isStaff ? staffWaiting.renovations : ownOpen.renovations,
      countLabel: isStaff
        ? (n) => plural(n, 'approved project upcoming', 'approved projects upcoming')
        : (n) => (n === 0 ? 'None in review' : plural(n, 'request in review', 'requests in review')),
    },
  ];

  return (
    <>
      <Head>
        <title>Services | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Reservations, moves and deliveries, visitors and renovation requests at Lakeside Tower." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <PortalPageHeader
            title="Services"
            intro="Requests to building staff and the board, all in one place."
          />
          <RoleNote>
            {isStaff
              ? 'Each card shows what’s waiting on staff right now.'
              : 'Each card shows how many of your own requests are open.'}
          </RoleNote>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {cards.map((c) => <Card key={c.title} card={c} />)}
          </ul>
        </div>
      </PortalLayout>
    </>
  );
}
