# Builds "Save to Board" for iPhone Shortcuts (share sheet → your board).
# Run: python3 build_shortcut.py  → Save-to-Board-unsigned.shortcut, then sign with `shortcuts sign`.
import plistlib, uuid

URL = "https://inspiration-board-one.vercel.app/api/capture"
U = lambda: str(uuid.uuid4()).upper()
OBJ = "￼"

def out(uid, name):
    return {"OutputUUID": uid, "Type": "ActionOutput", "OutputName": name}

def attach(a):  # a single variable in a parameter
    return {"Value": a, "WFSerializationType": "WFTextTokenAttachment"}

def tokens(text, by_pos):  # text with variables at given character positions
    return {"Value": {"string": text, "attachmentsByRange": {f"{{{p}, 1}}": a for p, a in by_pos.items()}},
            "WFSerializationType": "WFTextTokenString"}

def plain(s):
    return {"Value": {"string": s}, "WFSerializationType": "WFTextTokenString"}

def field(key, value, item_type=0):
    return {"WFItemType": item_type, "WFKey": plain(key), "WFValue": value}

def dict_value(items):
    return {"Value": {"WFDictionaryFieldValueItems": items}, "WFSerializationType": "WFDictionaryFieldValue"}

INPUT = {"Type": "ExtensionInput"}
ask, key, imgs, resize, conv, post1, post2 = (U() for _ in range(7))
grp = U()

auth = tokens("Bearer " + OBJ, {7: out(key, "Text")})
why = tokens(OBJ, {0: out(ask, "Provided Input")})

def post(uid, form_items):
    return {
        "WFWorkflowActionIdentifier": "is.workflow.actions.downloadurl",
        "WFWorkflowActionParameters": {
            "UUID": uid,
            "WFURL": URL,
            "WFHTTPMethod": "POST",
            "ShowHeaders": True,
            "WFHTTPHeaders": dict_value([field("Authorization", auth)]),
            "WFHTTPBodyType": "Form",
            "WFFormValues": dict_value(form_items),
        },
    }

actions = [
    {"WFWorkflowActionIdentifier": "is.workflow.actions.gettext",
     "WFWorkflowActionParameters": {"UUID": key, "WFTextActionText": ""}},
    {"WFWorkflowActionIdentifier": "is.workflow.actions.ask",
     "WFWorkflowActionParameters": {"UUID": ask, "WFInputType": "Text",
                                    "WFAskActionPrompt": "Why did you save this? 왜 저장했나요? (optional)",
                                    "WFAskActionDefaultAnswer": " "}},
    {"WFWorkflowActionIdentifier": "is.workflow.actions.detect.images",
     "WFWorkflowActionParameters": {"UUID": imgs, "WFInput": attach(INPUT)}},
    {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional",
     "WFWorkflowActionParameters": {"GroupingIdentifier": grp, "WFControlFlowMode": 0, "WFCondition": 100,
                                    "WFInput": {"Type": "Variable", "Variable": attach(out(imgs, "Images"))}}},
    {"WFWorkflowActionIdentifier": "is.workflow.actions.image.resize",
     "WFWorkflowActionParameters": {"UUID": resize, "WFImage": attach(out(imgs, "Images")),
                                    "WFImageResizeWidth": "1200"}},
    {"WFWorkflowActionIdentifier": "is.workflow.actions.image.convert",
     "WFWorkflowActionParameters": {"UUID": conv, "WFInput": attach(out(resize, "Resized Image")),
                                    "WFImageFormat": "JPEG", "WFImageCompressionQuality": 0.7,
                                    "WFImagePreserveMetadata": False}},
    post(post1, [
        field("file", {"Value": out(conv, "Converted Image"), "WFSerializationType": "WFTokenAttachmentParameterState"}, 5),
        field("why", why),
    ]),
    {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional",
     "WFWorkflowActionParameters": {"GroupingIdentifier": grp, "WFControlFlowMode": 1}},
    post(post2, [
        field("text", tokens(OBJ, {0: INPUT})),
        field("why", why),
    ]),
    {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional",
     "WFWorkflowActionParameters": {"GroupingIdentifier": grp, "WFControlFlowMode": 2, "UUID": U()}},
    {"WFWorkflowActionIdentifier": "is.workflow.actions.notification",
     "WFWorkflowActionParameters": {"WFNotificationActionTitle": "Inspiration Board",
                                    "WFNotificationActionBody": "Saved to Board ✓"}},
]

shortcut = {
    "WFWorkflowClientVersion": "2302.0.4",
    "WFWorkflowMinimumClientVersion": 900,
    "WFWorkflowMinimumClientVersionString": "900",
    "WFWorkflowIcon": {"WFWorkflowIconStartColor": 4282601983, "WFWorkflowIconGlyphNumber": 59511},
    "WFWorkflowTypes": ["ActionExtension"],
    "WFWorkflowInputContentItemClasses": ["WFImageContentItem", "WFURLContentItem", "WFStringContentItem",
                                          "WFSafariWebPageContentItem", "WFGenericFileContentItem"],
    "WFWorkflowOutputContentItemClasses": [],
    "WFWorkflowHasShortcutInputVariables": True,
    "WFQuickActionSurfaces": [],
    "WFWorkflowImportQuestions": [{
        "ActionIndex": 0, "Category": "Parameter", "ParameterKey": "WFTextActionText", "DefaultValue": "",
        "Text": "Paste your capture key from the board's Settings (starts with ibk_)",
    }],
    "WFWorkflowActions": actions,
}

with open("Save-to-Board-unsigned.shortcut", "wb") as f:
    plistlib.dump(shortcut, f, fmt=plistlib.FMT_BINARY)
print("built", len(actions), "actions")
