import type { Entry } from "./model";

export function CompanyLogo({
  item,
  size = 48,
  resolve,
}: {
  item: Entry;
  size?: number;
  resolve?: (url: string) => string;
}) {
  if (item.kind !== "experience" || !item.companyLogo) return null;
  return (
    <img
      className="company-logo"
      src={resolve ? resolve(item.companyLogo) : item.companyLogo}
      width={size}
      height={size}
      alt=""
    />
  );
}
