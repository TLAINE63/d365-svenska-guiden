# manage-register

- ISV newsletter enrollment accepts companies marked ISV in the main register even without vendor_slug; pass null to the existing newsletter RPC, retain opt-out and suppression checks, and never create a public vendor or send mail as a side effect, because the list includes sales prospects. Partner newsletters and monthly reports still require their partner record.