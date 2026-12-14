import { useParams } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import PageBackBar from '../components/common/PageBackBar';

export default function PolicyPage({ defaultType = '' }) {
  const { type: routeType } = useParams();
  const type = defaultType || routeType;
  const { settings } = useStoreSettings();

  const contentMap = {
    shipping: {
      title: 'Shipping Policy',
      body: settings?.shippingPolicy,
    },
    returns: {
      title: 'Return and Refund Policy',
      body: settings?.returnPolicy,
    },
    privacy: {
      title: 'Privacy Policy',
      body: settings?.privacyPolicy,
    },
    terms: {
      title: 'Terms and Conditions',
      body: settings?.termsAndConditions,
    },
  };

  if (type === 'faqs') {
    return (
      <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
        <PageBackBar title="Frequently Asked Questions" />
        <div className="space-y-4">
          {(settings?.faqs || []).map((faq, idx) => (
            <div key={faq._id || idx} className="card-boutique p-6">
              <h2 className="font-serif text-lg font-semibold text-charcoal">
                {faq.question}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/80">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const page = contentMap[type] || contentMap.shipping;

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title={page.title} />
      <div className="card-boutique p-6 sm:p-8">
        <div className="whitespace-pre-line text-sm leading-relaxed text-charcoal/85">
          {page.body}
        </div>
      </div>
    </div>
  );
}
