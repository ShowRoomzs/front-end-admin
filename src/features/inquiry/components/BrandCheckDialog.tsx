import {
  ActionDialog,
  DialogLabel,
  DialogSelect,
} from "@/common/components/Dialog/ActionDialog";
import { useAdminMe } from "@/common/hooks/useAdminMe";
import { useBusinessHolidays } from "@/common/hooks/useDue";
import toast from "@/common/lib/toast";
import { BRAND_CHECK_MAX_LENGTH } from "@/features/inquiry/constants/params";
import { useRequestBrandCheck } from "@/features/inquiry/hooks/useInquiryQueries";
import type { InquiryDetail } from "@/features/inquiry/types/inquiry";
import { getReviewDueDate } from "@/features/inquiry/utils/answerDue";
import { useGetOrderDetail } from "@/features/order/hooks/useOrderQueries";
import { useState } from "react";

/** 시안 B1 · B2 — 브랜드 확인 요청. 보낼 글을 미리 채우고 고칠 수 있다 */
export default function BrandCheckDialog(props: {
  inquiry: InquiryDetail;
  orderId: number;
  onClose: () => void;
}) {
  const { inquiry, orderId, onClose } = props;
  const { data: me } = useAdminMe();
  const { data: order } = useGetOrderDetail(orderId);
  const holidays = useBusinessHolidays();
  const { mutate, isPending } = useRequestBrandCheck(inquiry.inquiryId);

  const question =
    inquiry.thread.find((message) => message.role === "USER")?.content ?? "";
  const template = order
    ? `${order.orderNumber} 소비자 문의입니다.\n「${question}」\n확인해서 알려 주세요.`
    : "";
  const [edited, setEdited] = useState<string | null>(null);
  const [marketId, setMarketId] = useState("");
  const content = edited ?? template;

  const brands = [
    ...new Map(
      (order?.groups ?? []).map((group) => [group.marketId, group.brandName])
    ),
  ].map(([id, name]) => ({ id, name }));
  const brand =
    brands.length === 1
      ? brands[0]
      : brands.find((item) => String(item.id) === marketId);

  const handleConfirm = () => {
    if (!brand) return;
    mutate(
      {
        marketId: brand.id,
        brandName: brand.name,
        content: content.trim(),
        operatorName: me?.name ?? "운영자",
      },
      {
        onSuccess: () => {
          toast.success(`${brand.name}에 확인을 요청했습니다.`);
          onClose();
        },
      }
    );
  };

  return (
    <ActionDialog
      title="브랜드 확인 요청"
      confirmLabel="확인 요청"
      canConfirm={
        !!brand &&
        content.trim() !== "" &&
        content.length <= BRAND_CHECK_MAX_LENGTH
      }
      isSubmitting={isPending}
      onClose={onClose}
      onConfirm={handleConfirm}
    >
      {brands.length > 1 && (
        <div className="-mt-4">
          <DialogLabel htmlFor="brand-check-market" required>
            브랜드
          </DialogLabel>
          <DialogSelect
            id="brand-check-market"
            value={marketId}
            onChange={(event) => setMarketId(event.target.value)}
          >
            <option value="" disabled>
              선택
            </option>
            {brands.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </DialogSelect>
        </div>
      )}
      <div className={brands.length > 1 ? undefined : "-mt-4"}>
        <DialogLabel htmlFor="brand-check-content" required>
          {brands.length === 1 ? `${brands[0].name}에 보낼 글` : "보낼 글"}
        </DialogLabel>
        <textarea
          id="brand-check-content"
          value={content}
          maxLength={BRAND_CHECK_MAX_LENGTH}
          onChange={(event) => setEdited(event.target.value)}
          className="block h-[200px] w-full resize-y rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-[7px] text-[13px] leading-[1.6] text-sz-n-900 outline-none focus:border-sz-accent-500"
        />
      </div>
      <p className="mt-1.5 break-keep text-[12px] leading-[18px] text-sz-n-600">
        소비자에게는 「문의하신 내용을 확인하고 있어요」 알림을 보냅니다. 답변
        기한은{" "}
        <b>
          {getReviewDueDate(inquiry.createdAt, holidays).format("MM.DD")}까지
        </b>
        로 바뀝니다.
      </p>
    </ActionDialog>
  );
}
