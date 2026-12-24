"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ContinueButton, StepFrame } from "@/components/onboarding/step-frame";
import { PrivacyNotice } from "@/components/legal/privacy-notice";
import { isValidPhone, normalizePhone } from "@/lib/early-access/lead";

export function NameStep({
  value,
  onChange,
  phone,
  onPhoneChange,
  onContinue,
}: {
  value: string;
  onChange: (value: string) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  onContinue: () => void;
}) {
  const phoneValid = isValidPhone(normalizePhone(phone));
  const valid = value.trim().length > 0 && phoneValid;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onContinue();
      }}
    >
      <StepFrame
        title="היי! איך קוראים לך? 👋"
        subtitle="ככה יכירו אותך השותפים ללמידה"
        focusHeading={false}
        footer={<ContinueButton type="submit" disabled={!valid} />}
      >
        <Label htmlFor="onboarding-name" className="sr-only">
          שם מלא
        </Label>
        <Input
          id="onboarding-name"
          autoFocus
          autoComplete="name"
          maxLength={120}
          placeholder="שם פרטי ושם משפחה"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-14 rounded-[16px] border-[1.5px] bg-white px-4 text-lg shadow-none md:text-lg"
        />
        <Label htmlFor="onboarding-phone" className="sr-only">
          מספר טלפון
        </Label>
        <Input
          id="onboarding-phone"
          type="tel"
          dir="ltr"
          autoComplete="tel"
          maxLength={40}
          placeholder="050-1234567"
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          aria-describedby="onboarding-phone-hint"
          className="mt-3 h-14 rounded-[16px] border-[1.5px] bg-white px-4 text-right text-lg shadow-none md:text-lg"
        />
        <p id="onboarding-phone-hint" className="mt-2 text-sm text-muted-foreground">
          מספר הטלפון לא מוצג לסטודנטים אחרים
        </p>
        <PrivacyNotice context="onboarding" className="mt-4" />
      </StepFrame>
    </form>
  );
}
