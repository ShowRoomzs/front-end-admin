import { LINK_CLASS } from "@/common/components/Panel/panelStyle";
import { MODUSIGN_DASHBOARD_URL } from "@/features/contract/constants/params";

export default function ModusignLink() {
  return (
    <a
      href={MODUSIGN_DASHBOARD_URL}
      target="_blank"
      rel="noreferrer"
      className={LINK_CLASS}
    >
      모두싸인 열기 ↗
    </a>
  );
}
