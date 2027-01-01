import { ActionDialog } from "@/common/components/Dialog/ActionDialog";

/** 입점 신청 승인 창(시안 02 C2) — 입력할 것이 없다 */
export default function ApplicationApprovalModal(props: {
  marketName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onApprove: () => void;
}) {
  const { marketName, isSubmitting, onClose, onApprove } = props;
  return (
    <ActionDialog
      title="입점 신청 승인"
      confirmLabel="승인"
      width={400}
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onApprove}
    >
      <p>
        <b>{marketName}</b>의 입점 신청을 승인하시겠습니까?
      </p>
      <p className="mt-5">
        승인 시 계정이 즉시 활성화되고 신청자에게 <b>이메일</b>로 통지됩니다.
        신청자는 로그인 후 온보딩(반품 수취 주소 등)을 마쳐야 서비스를 쓸 수
        있습니다.
      </p>
    </ActionDialog>
  );
}
