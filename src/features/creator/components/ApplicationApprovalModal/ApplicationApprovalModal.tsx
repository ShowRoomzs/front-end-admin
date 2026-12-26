import { ReviewDialog } from "@/features/review/components/ReviewDialog";

/** 입점 신청 승인 창(시안 03 C2) — 입력할 것이 없다 */
export default function ApplicationApprovalModal(props: {
  accountId: string;
  isSubmitting: boolean;
  onClose: () => void;
  onApprove: () => void;
}) {
  const { accountId, isSubmitting, onClose, onApprove } = props;
  return (
    <ReviewDialog
      title="입점 신청 승인"
      kind="approve"
      isSubmitting={isSubmitting}
      onClose={onClose}
      onConfirm={onApprove}
    >
      <p>
        <b>@{accountId}</b>의 입점 신청을 승인하시겠습니까?
      </p>
      <p className="mt-5">
        승인 시 계정이 즉시 활성화되고 신청자에게 <b>이메일</b>로 통지됩니다.
        브랜드 제안 초대로 들어온 신청이면 그 브랜드의 연결 요청이{" "}
        <b>요청함</b>에 들어갑니다. 신청자는 로그인 후 온보딩(쇼룸명·사업자
        여부·정산계좌)을 마쳐야 서비스를 쓸 수 있습니다.
      </p>
    </ReviewDialog>
  );
}
