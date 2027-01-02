# Printer Museum viewer

The one viewer behind the moving printers of the [Printer Museum Archives](https://printermuseum.xyz). It runs in the browser and shows three things:

- **A printer to move by hand.** The model comes from the maker's own CAD. Each part follows the joint it has in the real machine, so screws and pulleys turn at their real ratio.
- **A recorded print.** The firmware is the real one, running on a simulated control board. Each motor turns by the pulses it sent.
- **A build guide.** The same model, put together step by step.

## Where the printers are

Each brand has its own repo with its models, prints and guides. Their pages load the viewer from here.

| Brand | Site | Files |
|---|---|---|
| Bambu Lab | [bambu-models](https://printermuseum.github.io/bambu-models/) | [GitHub](https://github.com/printermuseum/bambu-models) |
| Creality | [creality-models](https://printermuseum.github.io/creality-models/) | [GitHub](https://github.com/printermuseum/creality-models) |
| E3D | [e3d-models](https://printermuseum.github.io/e3d-models/) | [GitHub](https://github.com/printermuseum/e3d-models) |
| LulzBot | [lulzbot-models](https://printermuseum.github.io/lulzbot-models/) | [GitHub](https://github.com/printermuseum/lulzbot-models) |
| MakerBot | [makerbot-models](https://printermuseum.github.io/makerbot-models/) | [GitHub](https://github.com/printermuseum/makerbot-models) |
| Printrbot | [printrbot-models](https://printermuseum.github.io/printrbot-models/) | [GitHub](https://github.com/printermuseum/printrbot-models) |
| Prusa | [prusa-models](https://printermuseum.github.io/prusa-models/) | [GitHub](https://github.com/printermuseum/prusa-models) |
| RepRap family | [reprap-models](https://printermuseum.github.io/reprap-models/) | [GitHub](https://github.com/printermuseum/reprap-models) |
| SeeMeCNC | [seemecnc-models](https://printermuseum.github.io/seemecnc-models/) | [GitHub](https://github.com/printermuseum/seemecnc-models) |
| Ultimaker | [ultimaker-models](https://printermuseum.github.io/ultimaker-models/) | [GitHub](https://github.com/printermuseum/ultimaker-models) |
| Single designers and small makers | [other-models](https://printermuseum.github.io/other-models/) | [GitHub](https://github.com/printermuseum/other-models) |
| Voron | [voron-models](https://printermuseum.github.io/voron-models/) | [GitHub](https://github.com/printermuseum/voron-models) |

## Put one in your page

```html
<iframe src="https://printermuseum.github.io/printrbot-models/view/?sim=printrbot-play-benchy&embed=1" width="100%" height="560" style="border:0" title="Printrbot Play printing a 3DBenchy"></iframe>
```

`?model=NAME` instead of `?sim=NAME` gives the machine alone. `&t=SECONDS` and `&speed=N` set where and how fast it starts, `&theme=light` or `dark` fixes the colors.

## Add a printer

See [ADDING.md](ADDING.md). Something wrong on a page, or a printer missing? [Open an issue](https://github.com/printermuseum/archives/issues) at the museum.

## License

Viewer and tools: MIT ([LICENSE](LICENSE)). `view/lib` is three.js, MIT ([its license](view/lib/LICENSE-three)). The printers have their own licenses, named in each brand's repo.

## Who decides

The account @raykholo maintains this project and decides what goes in. See [MAINTAINERS.md](MAINTAINERS.md).
