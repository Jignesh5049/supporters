import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  FileText,
  Mail,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@supporters/ui-native/components/icon';
import { Input } from '@supporters/ui-native/components/input';
import { Text } from '@supporters/ui-native/components/text';
import { openEmailLink, openPhoneLink } from '../features/account/open-link';

const SUPPORT_EMAIL = 'support@supporters.in';

const FAQS = [
  [
    'Business',
    'How do I verify my business?',
    'Submit your GSTIN certificate and business PAN in Business Hub > Verification.',
  ],
  [
    'Account',
    'Can I buy and sell with one account?',
    'Yes. A personal account can browse, enquire, and create a business page.',
  ],
  [
    'Subscription',
    'What does Premium include?',
    'Premium adds verified supplier credentials, more catalogue capacity, and improved discovery placement.',
  ],
  [
    'Messages',
    'How do buyer enquiries work?',
    'An enquiry creates a message thread with the buyer’s requested quantity, location, and notes.',
  ],
  [
    'Payments',
    'Does Supporters take commission?',
    'No. Buyers and suppliers agree trade terms and payments directly with one another.',
  ],
  [
    'Products',
    'Where do I set MOQ?',
    'Set minimum order quantity and packaging details while creating or editing a product.',
  ],
] as const;

type LegalKey = 'privacy' | 'terms' | 'refund-policy' | 'community-guidelines';

const LEGAL: Record<LegalKey, { title: string; updated: string; sections: [string, string[]][] }> =
  {
    privacy: {
      title: 'Privacy Policy',
      updated: 'October 2026',
      sections: [
        [
          'Information we collect',
          [
            'We collect account, business, and verification information you provide, plus device diagnostics used to improve reliability.',
          ],
        ],
        [
          'How trade information is used',
          [
            'Public listings and business details help buyers discover suppliers. Private enquiry messages are not sold to advertising networks.',
          ],
        ],
        [
          'Retention and deletion',
          [
            'You can export account data or request account deletion in Settings. Associated data is removed according to our retention policy.',
          ],
        ],
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      updated: 'October 2026',
      sections: [
        [
          'Platform scope',
          [
            'Supporters is a business discovery and networking platform. Members are responsible for their listings, quotes, orders, and fulfilment.',
          ],
        ],
        [
          'Verification',
          [
            'Verification submissions must be authentic. Misleading listings or fraudulent enquiries may lead to suspension.',
          ],
        ],
        [
          'Direct trade',
          [
            'Purchase orders and freight agreements are made directly between members; Supporters is not a party to those contracts.',
          ],
        ],
      ],
    },
    'refund-policy': {
      title: 'Refund & Cancellation Policy',
      updated: 'October 2026',
      sections: [
        [
          'Premium subscriptions',
          [
            'Annual Premium subscriptions have a seven-day refund period from initial activation. Contact billing@supporters.in with your invoice details.',
          ],
        ],
        [
          'Commercial transactions',
          [
            'Goods bought from independent sellers are governed by the seller’s own return terms and the relevant purchase agreement.',
          ],
        ],
      ],
    },
    'community-guidelines': {
      title: 'Community Guidelines',
      updated: 'October 2026',
      sections: [
        [
          'Authentic business conduct',
          [
            'Use accurate pricing, minimum order quantities, availability, and turnaround estimates. Spam and misleading promotions are not allowed.',
          ],
        ],
        [
          'Reviews and feedback',
          [
            'Reviews must reflect genuine commercial experience. Manipulated or defamatory content may be removed.',
          ],
        ],
        [
          'Respectful communication',
          [
            'Harassment, abusive language, and unauthorised solicitation can result in account action.',
          ],
        ],
      ],
    },
  };

function ScreenHeader({ title }: { title: string }) {
  const router = useRouter();
  return (
    <View className="border-border bg-card flex-row items-center gap-2 border-b px-3 py-2.5">
      <Pressable
        className="bg-muted size-11 items-center justify-center rounded-full"
        onPress={() => router.back()}
        accessibilityLabel="Go back"
      >
        <Icon as={ChevronLeft} size={20} />
      </Pressable>
      <Text className="text-base font-bold">{title}</Text>
    </View>
  );
}

function OpenEmail({ label = SUPPORT_EMAIL }: { label?: string }) {
  return (
    <Pressable onPress={() => void openEmailLink(label)} className="flex-row items-center gap-2">
      <Icon as={Mail} size={16} className="text-primary" />
      <Text className="text-primary text-sm font-semibold">{label}</Text>
    </Pressable>
  );
}

export function AboutScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} className="bg-background flex-1">
      <ScreenHeader title="About Supporters" />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-10" showsVerticalScrollIndicator={false}>
        <View className="bg-primary rounded-3xl p-6">
          <Text className="text-primary-foreground text-2xl font-bold">
            Made for the people who make India.
          </Text>
          <Text className="text-primary-foreground/85 mt-2 text-sm leading-5">
            Supporters connects buyers, suppliers, and service providers through a trusted B2B
            community.
          </Text>
        </View>
        <View className="border-border bg-card gap-3 rounded-2xl border p-5">
          <Text className="text-base font-bold">What we believe</Text>
          <Text variant="muted" className="text-sm leading-5">
            Commerce is stronger when businesses can see real updates, ask direct questions, and
            build trust before placing an order.
          </Text>
        </View>
        <View className="border-border bg-card gap-3 rounded-2xl border p-5">
          <Text className="text-base font-bold">Platform information</Text>
          <Text variant="muted" className="text-sm">
            Supporters Technologies India Pvt Ltd · Ahmedabad, Gujarat
          </Text>
          <OpenEmail label="hello@supporters.in" />
          <Pressable
            onPress={() => void openPhoneLink('+919825014890')}
            className="flex-row items-center gap-2"
          >
            <Icon as={Phone} size={16} className="text-primary" />
            <Text className="text-primary text-sm font-semibold">+91 98250 14890</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function HelpScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(0);
  const visible = useMemo(
    () => FAQS.filter((faq) => faq.join(' ').toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  return (
    <SafeAreaView edges={['top', 'bottom']} className="bg-background flex-1">
      <ScreenHeader title="Help Center" />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
          <View className="bg-primary-soft gap-3 rounded-3xl p-5">
            <View className="bg-card size-11 items-center justify-center rounded-2xl">
              <Icon as={CircleHelp} size={22} className="text-primary" />
            </View>
            <Text className="text-xl font-bold">How can we help?</Text>
            <Text variant="muted" className="text-sm">
              Find answers about onboarding, verification, messages, and catalogue management.
            </Text>
            <View className="justify-center">
              <Input
                value={query}
                onChangeText={setQuery}
                placeholder="Search help topics"
                className="bg-card pl-10"
              />
              <View pointerEvents="none" className="absolute left-3">
                <Icon as={Search} size={16} className="text-muted-foreground" />
              </View>
            </View>
          </View>
          <View className="border-border bg-card gap-2 rounded-2xl border p-3">
            <Text className="px-2 py-1 text-base font-bold">Frequently asked questions</Text>
            {visible.map(([category, question, answer], index) => {
              const expanded = open === index;
              return (
                <Pressable
                  key={question}
                  onPress={() => setOpen(expanded ? -1 : index)}
                  className="border-border rounded-xl border p-3"
                >
                  <View className="flex-row items-center gap-2">
                    <Text className="bg-primary-soft text-primary rounded-md px-2 py-0.5 text-xs font-semibold">
                      {category}
                    </Text>
                    <Text className="flex-1 text-sm font-semibold">{question}</Text>
                    <Icon
                      as={ChevronDown}
                      size={16}
                      className={expanded ? 'text-primary' : 'text-muted-foreground'}
                    />
                  </View>
                  {expanded && (
                    <Text variant="muted" className="mt-3 text-sm leading-5">
                      {answer}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
          <View className="border-border bg-card gap-3 rounded-2xl border p-5">
            <Text className="text-base font-bold">Need more help?</Text>
            <Text variant="muted" className="text-sm">
              For account, payment, or app issues, contact the Supporters helpdesk.
            </Text>
            <OpenEmail />
            <Pressable
              onPress={() => router.push('/report-problem')}
              className="flex-row items-center gap-2"
            >
              <Icon as={AlertTriangle} size={16} className="text-destructive" />
              <Text className="text-destructive text-sm font-semibold">Report a problem</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ReportProblemScreen() {
  const router = useRouter();
  return (
    <SafeAreaView edges={['top', 'bottom']} className="bg-background flex-1">
      <ScreenHeader title="Report a problem" />
      <ScrollView contentContainerClassName="p-4 pb-10">
        <View className="border-border bg-card gap-5 rounded-2xl border p-5">
          <View className="flex-row items-center gap-3">
            <View className="bg-destructive-soft size-11 items-center justify-center rounded-xl">
              <Icon as={AlertTriangle} size={20} className="text-destructive" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold">Tell us what went wrong</Text>
              <Text variant="muted" className="text-sm">
                We will look into it.
              </Text>
            </View>
          </View>
          <View className="gap-1">
            <Text className="text-sm font-bold">A post, comment, message, or business</Text>
            <Text variant="muted" className="text-sm leading-5">
              Use the Report option on that item. It reaches moderators with the relevant content
              attached.
            </Text>
          </View>
          <View className="gap-2">
            <Text className="text-sm font-bold">Account, payment, or app problem</Text>
            <Text variant="muted" className="text-sm leading-5">
              Email us from your account address. Include an invoice number for payment questions.
            </Text>
            <OpenEmail />
          </View>
          <Pressable onPress={() => router.push('/help')}>
            <Text className="text-primary text-sm font-semibold">Back to Help Center</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function LegalScreen({ document }: { document: LegalKey }) {
  const legal = LEGAL[document];
  return (
    <SafeAreaView edges={['top', 'bottom']} className="bg-background flex-1">
      <ScreenHeader title={legal.title} />
      <ScrollView contentContainerClassName="gap-5 p-4 pb-10">
        <View className="border-border bg-card gap-2 rounded-2xl border p-5">
          <View className="flex-row items-center gap-2">
            <Icon as={ShieldCheck} size={17} className="text-primary" />
            <Text className="text-primary text-xs font-semibold">
              Supporters legal & compliance
            </Text>
          </View>
          <Text className="text-xl font-bold">{legal.title}</Text>
          <Text variant="muted" className="text-xs">
            Last updated: {legal.updated}
          </Text>
        </View>
        <View className="border-border bg-card gap-5 rounded-2xl border p-5">
          {legal.sections.map(([title, paragraphs], index) => (
            <View key={title} className="gap-2">
              <Text className="text-sm font-bold">
                {index + 1}. {title}
              </Text>
              {paragraphs.map((paragraph) => (
                <Text key={paragraph} variant="muted" className="text-sm leading-5">
                  {paragraph}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
