function pageMetadata(title, description) {
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website"
    }
  };
}
export {
  pageMetadata
};
