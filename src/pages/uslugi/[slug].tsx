import type { NextPage, GetStaticPaths, GetStaticProps, InferGetStaticPropsType } from 'next';
import Head from 'next/head';
import { getPlaiceholder } from 'plaiceholder';

import { getAllServices, getService, getServiceSlugs } from 'src/lib/contentful/api';
import { offersData } from 'src/modules/home/components/Offers';
import { Service } from 'src/lib/contentful/types';
import { BlogPostTemplate } from 'src/common/components/BlogPostTemplate';
import { buildUrl } from 'src/lib/contentful/utils';
import { AsideProps } from 'src/common/components/AsideMenu';
import serviceMetaTitles from 'src/service-meta-titles.json';

const useLocalServiceMetaTitles = true;
const metaTitles: Partial<Record<string, string>> = serviceMetaTitles;

const servicesWithMetaOnlyIntroduction = new Set([
  'powloki-ochronne',
  'zabezpieczenie-lakieru',
  'usuwanie-wgniecen-pdr',
]);
const servicesWithoutPageIntroduction = new Set([
  ...servicesWithMetaOnlyIntroduction,
  'uslugi-tapicerskie',
  'myjnia-parowa',
]);
const servicesWithH1 = new Set([
  ...servicesWithoutPageIntroduction,
  'korekta-lakieru',
  'detailing-wnetrza',
]);

const metaDescriptions = new Map([
  [
    'korekta-lakieru',
    'Oferujemy korektę lakieru, usuwanie rys i hologramów oraz naprawę odprysków. Sprawdź usługi polerowania samochodu w Radomiu!',
  ],
  [
    'detailing-wnetrza',
    'Detailing wnętrza samochodu w Radomiu. Pranie tapicerki, czyszczenie i konserwacja skóry, pielęgnacja plastików oraz dywaników samochodowych.',
  ],
]);

export const ServicePage: NextPage<InferGetStaticPropsType<typeof getStaticProps>> = ({
  service,
  mainImageBlurDataURL,
  asideProps,
  metaTitle,
}) => {
  const crumbs = [{ name: 'Usługi', href: '/#uslugi' }, { name: service.title || '' }];
  const metaDescription = metaDescriptions.get(service.slug);

  return (
    <>
      <BlogPostTemplate
        data={service}
        mainImageBlurDataURL={mainImageBlurDataURL}
        crumbs={crumbs}
        asideProps={asideProps}
        titleElement={servicesWithH1.has(service.slug) ? 'h1' : undefined}
        showIntroduction={!servicesWithoutPageIntroduction.has(service.slug)}
      />
      {(metaTitle || metaDescription) && (
        <Head>
          {metaTitle && <title>{metaTitle}</title>}
          {metaDescription && (
            <meta key="description" name="description" content={metaDescription} />
          )}
        </Head>
      )}
    </>
  );
};

type Props = {
  service: Service;
  mainImageBlurDataURL?: string;
  asideProps: AsideProps;
  metaTitle: string | null;
};

export const getStaticProps: GetStaticProps<Props, { slug: string }> = async (context) => {
  const slug = context.params?.slug || '/';

  const service = await getService(slug);

  if (!service) {
    return {
      notFound: true,
    };
  }

  const noOfServices = offersData.length;
  const otherServices = await getAllServices(noOfServices, slug);
  const asideProps: AsideProps = {
    type: 'uslugi',
    data: otherServices.map(({ slug, title, introduction, mainImage }) => {
      return {
        slug,
        title: title || '',
        description: servicesWithMetaOnlyIntroduction.has(slug) ? '' : introduction || '',
        imgSrc: buildUrl(mainImage?.fields.file.url) || '',
      };
    }),
  };

  const mainImageUrl = buildUrl(service.mainImage?.fields.file.url);
  let mainImageBlurDataURL: string | undefined;

  try {
    if (mainImageUrl) {
      const { base64 } = await getPlaiceholder(mainImageUrl);
      mainImageBlurDataURL = base64;
    }
  } catch (err) {
    console.error('error in index.tsx -> getStaticProps', err);
  }

  const configuredTitle = useLocalServiceMetaTitles ? metaTitles[slug] : undefined;
  const metaTitle = typeof configuredTitle === 'string' ? configuredTitle.trim() || null : null;

  return {
    props: { service, mainImageBlurDataURL, asideProps, metaTitle },
    revalidate: 60, // re-generate the page every 1min
  };
};

export const getStaticPaths: GetStaticPaths = async () => {
  const slugs = await getServiceSlugs();

  const paths = slugs.map((slug) => {
    return {
      params: { slug },
    };
  });

  return { paths, fallback: false };
};

export default ServicePage;
