"use client";

import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { PRIVACY_PATH } from "@/lib/legal/privacy";
import { TERMS_PATH } from "@/lib/legal/terms";
import { AvatarUploader } from "@/components/profile/avatar-uploader";
import { ContinueButton, StepFrame } from "@/components/onboarding/step-frame";

// Optional: a photo, or one of the ready-made avatars; with neither, an
// automatic avatar is shown. Saved on pick (AvatarUploader), independent of
// finishing the wizard.
export function PhotoStep({
  userId,
  fullName,
  avatarPath,
  onFinish,
  pending,
  marketing,
  onMarketingChange,
}: {
  userId: string;
  fullName: string;
  avatarPath: string | null;
  onFinish: () => void;
  pending: boolean;
  marketing: boolean;
  onMarketingChange: (marketing: boolean) => void;
}) {
  return (
    <StepFrame
      title="ונשאר רק לחייך 📸"
      subtitle={
        <>
          <p>האנושיות היא חלק בלתי נפרד מהקהילה,</p>
          <p>לכן חשוב לנו שתעלו תמונה (:</p>
          <p className="mt-2 font-semibold text-ink-2">מתביישים? אפשר גם אווטאר.</p>
        </>
      }
      footer={
        <ContinueButton disabled={pending} onClick={onFinish}>
          {pending ? "שומרים הכל..." : "סיום ההרשמה"}
        </ContinueButton>
      }
    >
      <div className="flex flex-col items-center gap-4 py-4">
        <p className="text-sm text-muted-foreground">לחצו על המצלמה כדי להעלות תמונה (עד 2MB)</p>
        <AvatarUploader userId={userId} fullName={fullName} avatarPath={avatarPath} withPresets />

        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <Checkbox
            checked={marketing}
            onCheckedChange={(checked) => onMarketingChange(checked === true)}
            className="mt-0.5"
          />
          <span>אשמח לקבל עדכונים והטבות במייל ובטלפון (לא חובה)</span>
        </label>
        <p className="text-center text-xs text-muted-foreground">
          בסיום ההרשמה אתם מאשרים את{" "}
          <Link href={TERMS_PATH} target="_blank" className="text-primary underline">
            תנאי השימוש
            <span className="sr-only"> (נפתח בלשונית חדשה)</span>
          </Link>{" "}
          ואת{" "}
          <Link href={PRIVACY_PATH} target="_blank" className="text-primary underline">
            מדיניות הפרטיות
            <span className="sr-only"> (נפתח בלשונית חדשה)</span>
          </Link>
        </p>
      </div>
    </StepFrame>
  );
}
