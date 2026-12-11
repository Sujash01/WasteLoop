/* Consistent 2px-stroke WasteLoop icon set */
function Icon({ size = 20, className = '', children, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export const HomeIcon = p => (
  <Icon {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" /><path d="M9 21v-6h6v6" /></Icon>
);
export const InfoIcon = p => (
  <Icon {...p}><circle cx="12" cy="12" r="9" /><path d="M12 16v-4" /><path d="M12 8h.01" /></Icon>
);
export const MapPinIcon = p => (
  <Icon {...p}><path d="M12 21s-6-5.4-6-10.5a6 6 0 1 1 12 0C18 15.6 12 21 12 21Z" /><circle cx="12" cy="10.5" r="2.2" /></Icon>
);
export const TruckIcon = p => (
  <Icon {...p}><path d="M10 17h4V5H2v12h3" /><path d="M14 8h4l4 4v5h-3" /><circle cx="7.5" cy="17.5" r="2.2" /><circle cx="17.5" cy="17.5" r="2.2" /></Icon>
);
export const RouteIcon = p => (
  <Icon {...p}><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H13a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h4.5" /></Icon>
);
export const GridIcon = p => (
  <Icon {...p}><rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" /></Icon>
);
export const BookIcon = p => (
  <Icon {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></Icon>
);
export const AlertIcon = p => (
  <Icon {...p}><circle cx="12" cy="12" r="9" /><path d="M12 8v4" /><path d="M12 16h.01" /></Icon>
);
export const TrophyIcon = p => (
  <Icon {...p}><path d="M6 9H4a2 2 0 0 1-2-2V5h4" /><path d="M18 9h2a2 2 0 0 0 2-2V5h-4" /><path d="M6 4h12v6a6 6 0 0 1-12 0V4Z" /><path d="M12 16v4" /><path d="M8 20h8" /></Icon>
);
export const MailIcon = p => (
  <Icon {...p}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></Icon>
);
export const PlusIcon = p => (
  <Icon {...p}><path d="M12 5v14" /><path d="M5 12h14" /></Icon>
);
export const SearchIcon = p => (
  <Icon {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></Icon>
);
export const ChevronRightIcon = p => (
  <Icon {...p}><path d="m9 6 6 6-6 6" /></Icon>
);
export const ChevronDownIcon = p => (
  <Icon {...p}><path d="m6 9 6 6 6-6" /></Icon>
);
export const ArrowLeftIcon = p => (
  <Icon {...p}><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></Icon>
);
export const ArrowRightIcon = p => (
  <Icon {...p}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></Icon>
);
export const MoreVerticalIcon = p => (
  <Icon {...p}><circle cx="12" cy="5.5" r="1.3" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" /><circle cx="12" cy="18.5" r="1.3" fill="currentColor" stroke="none" /></Icon>
);
export const CloseIcon = p => (
  <Icon {...p}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>
);
export const MenuIcon = p => (
  <Icon {...p}><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></Icon>
);
export const SunIcon = p => (
  <Icon {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Icon>
);
export const MoonIcon = p => (
  <Icon {...p}><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11Z" /></Icon>
);
export const CheckIcon = p => (
  <Icon {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>
);
export const RecycleIcon = p => (
  <Icon {...p}>
    <path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L5.5 12" />
    <path d="M17 19h2.2a1.8 1.8 0 0 0 1.6-2.7L18.5 12" />
    <path d="m10 5 1.1-1.9a1.8 1.8 0 0 1 3.1 0L16 6" />
    <path d="m14 19 2.5-2.5L14 14" />
    <path d="m5 15 1-3.4 3.4 1" />
    <path d="m17.5 7.5-3.4-1 1-3.4" />
  </Icon>
);
export const AwardIcon = p => (
  <Icon {...p}><circle cx="12" cy="9" r="6" /><path d="m9 14.5-1.5 7 4.5-2.5 4.5 2.5-1.5-7" /></Icon>
);
export const LeafIcon = p => (
  <Icon {...p}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.4 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z" /><path d="M2 21c0-3 1.8-5.4 5-6.4" /></Icon>
);
export const LogOutIcon = p => (
  <Icon {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></Icon>
);
export const LogInIcon = p => (
  <Icon {...p}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="m10 17 5-5-5-5" /><path d="M15 12H3" /></Icon>
);
export const UserIcon = p => (
  <Icon {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></Icon>
);
export const ExternalIcon = p => (
  <Icon {...p}><path d="M14 5h5v5" /><path d="M10 14 19 5" /><path d="M19 14v5H5V5h5" /></Icon>
);
export const EditIcon = p => (
  <Icon {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></Icon>
);
export const TrashIcon = p => (
  <Icon {...p}><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /></Icon>
);
export const CameraIcon = p => (
  <Icon {...p}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2Z" /><circle cx="12" cy="13" r="4" /></Icon>
);
export const FileTextIcon = p => (
  <Icon {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /><path d="M8 13h8" /><path d="M8 17h5" /></Icon>
);
export const SparkleIcon = p => (
  <Icon {...p}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" /></Icon>
);
