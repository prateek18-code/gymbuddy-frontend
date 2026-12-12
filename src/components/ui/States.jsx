import { LoaderCircle } from "lucide-react";
import Button from "./Button";

export const Spinner = ({ label = "Loading" }) => (
  <div className="grid place-items-center py-20 text-muted" role="status" aria-label={label}>
    <LoaderCircle className="size-7 animate-spin text-accent" />
  </div>
);

export const Empty = ({ icon: Icon, title, text, action }) => (
  <div className="grid place-items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
    {Icon && <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-accent/12 text-accent"><Icon className="size-7" /></span>}
    <h3 className="display-tight text-xl font-bold">{title}</h3>
    {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
    {action && <Button to={action.to} onClick={action.onClick} className="mt-5">{action.label}</Button>}
  </div>
);

export const PageTitle = ({ title, sub, right }) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="display text-3xl font-extrabold sm:text-4xl">{title}</h1>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
    {right}
  </header>
);
