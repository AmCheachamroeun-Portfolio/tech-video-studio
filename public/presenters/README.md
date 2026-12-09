# Presenter images

Optional. The built-in SVG placeholder is used until you add a folder here. See docs/PRESENTER.md.

    public/presenters/<name>/neutral.png      (required: fallback for any missing pose)
    public/presenters/<name>/thinking.png
    ...                                      (ten pose names, see docs/PRESENTER.md)

Use it with: `<Presenter assets={{ kind: "images", dir: "presenters/<name>" }} ... />`
